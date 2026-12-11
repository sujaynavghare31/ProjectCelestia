"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Image, Link2, LoaderCircle, MessageCircle, Share2, ShieldCheck, Send } from "lucide-react";
import {
  buildShareUrl,
  buildTwitterShareUrl,
  buildWhatsAppShareText,
  type ShareChartInput,
} from "@/lib/charts/share-link";
import type { KundaliExportInput } from "@/lib/charts/export-kundali-report";

const ANONYMOUS_SESSION_KEY = "celestia-share-hide-name";
const ANONYMOUS_CHANGE_EVENT = "celestia-share-hide-name-change";

type Props = {
  input: ShareChartInput;
  disabled: boolean;
  imageInput: (anonymous: boolean) => KundaliExportInput | null;
  buildLink?: (input: ShareChartInput) => string;
  onPdf?: (report: KundaliExportInput) => Promise<void>;
  onPng?: (report: KundaliExportInput) => Promise<void>;
};

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Clipboard access is unavailable in this browser.");
}

function downloadPng(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "kundali-chart.png";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ShareChartMenu({ input, disabled, imageInput, buildLink, onPdf, onPng }: Props) {
  const [open, setOpen] = useState(false);
  const [mobileMenuTop, setMobileMenuTop] = useState<number | null>(null);
  const [anonymous, setAnonymous] = useState(false);
  const [deviceShareAvailable, setDeviceShareAvailable] = useState(false);
  const [busy, setBusy] = useState<"link" | "image" | "device" | "pdf" | "png" | null>(null);
  const [status, setStatus] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const statusTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareInput = { ...input, anonymous };
  const shareUrl = disabled
    ? ""
    : buildLink
      ? buildLink(shareInput)
      : buildShareUrl("https://jyotishi.tech", shareInput);

  useEffect(() => {
    try {
      setAnonymous(window.sessionStorage.getItem(ANONYMOUS_SESSION_KEY) === "true");
    } catch {
      setAnonymous(false);
    }
    setDeviceShareAvailable(typeof navigator.share === "function");
    const handleAnonymousChange = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      if (typeof detail === "boolean") setAnonymous(detail);
    };
    window.addEventListener(ANONYMOUS_CHANGE_EVENT, handleAnonymousChange);
    return () => window.removeEventListener(ANONYMOUS_CHANGE_EVENT, handleAnonymousChange);
  }, []);

  useEffect(() => () => {
    if (statusTimeout.current) clearTimeout(statusTimeout.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setMobileMenuTop(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setMobileMenuTop(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const showStatus = (message: string) => {
    setStatus(message);
    if (statusTimeout.current) clearTimeout(statusTimeout.current);
    statusTimeout.current = setTimeout(() => setStatus(""), 2000);
  };

  const updateAnonymous = (value: boolean) => {
    setAnonymous(value);
    try {
      window.sessionStorage.setItem(ANONYMOUS_SESSION_KEY, String(value));
    } catch {
      // The privacy choice still applies for this mounted menu if session storage is unavailable.
    }
    window.dispatchEvent(new CustomEvent(ANONYMOUS_CHANGE_EVENT, { detail: value }));
  };

  const copyInteractiveLink = async () => {
    setBusy("link");
    try {
      await copyText(shareUrl);
      showStatus("✓ Link copied");
    } catch (error) {
      showStatus(error instanceof Error ? error.message : "The link could not be copied.");
    } finally {
      setBusy(null);
    }
  };

  const createImage = async () => {
    const report = imageInput(anonymous);
    if (!report) throw new Error("Both charts must finish calculating before an image can be created.");
    const { renderKundaliPngBlob } = await import("@/lib/charts/export-kundali-report");
    return renderKundaliPngBlob(report);
  };

  const copyChartImage = async () => {
    setBusy("image");
    try {
      const blob = await createImage();
      try {
        if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
          throw new Error("Image clipboard access is unavailable.");
        }
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showStatus("✓ Image copied — paste anywhere");
      } catch {
        downloadPng(blob);
        showStatus("Clipboard blocked — PNG download started");
      }
    } catch (error) {
      showStatus(error instanceof Error ? error.message : "The chart image could not be created.");
    } finally {
      setBusy(null);
    }
  };

  const shareViaDevice = async () => {
    if (typeof navigator.share !== "function") return;
    setBusy("device");
    try {
      const text = buildWhatsAppShareText(shareInput, shareUrl);
      const report = imageInput(anonymous);
      if (report) {
        const { renderKundaliPngBlob } = await import("@/lib/charts/export-kundali-report");
        const blob = await renderKundaliPngBlob(report);
        const file = new File([blob], "kundali-chart.png", { type: "image/png" });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: "Project Celestia chart", text, files: [file] });
          return;
        }
      }
      await navigator.share({ title: "Project Celestia chart", text });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        showStatus("Sharing canceled");
      } else {
        showStatus(error instanceof Error ? error.message : "The chart could not be shared.");
      }
    } finally {
      setBusy(null);
    }
  };

  const downloadReport = async (format: "pdf" | "png") => {
    setBusy(format);
    try {
      const report = imageInput(anonymous);
      if (!report) throw new Error("Both charts must finish calculating before a report can be created.");
      if (format === "pdf") {
        if (!onPdf) return;
        await onPdf(report);
      } else {
        if (!onPng) return;
        await onPng(report);
      }
    } catch (error) {
      showStatus(error instanceof Error ? error.message : `The ${format.toUpperCase()} report could not be created.`);
    } finally {
      setBusy(null);
    }
  };

  const openMenu = () => {
    if (open) {
      setOpen(false);
      setMobileMenuTop(null);
      return;
    }
    const bounds = triggerRef.current?.getBoundingClientRect();
    if (window.innerWidth < 640 && bounds) {
      const panelHeight = Math.min(440, window.innerHeight - 32);
      setMobileMenuTop(Math.max(16, Math.min(bounds.bottom + 8, window.innerHeight - panelHeight - 16)));
    } else {
      setMobileMenuTop(null);
    }
    setOpen(true);
  };

  const openExternal = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        title="Share or export chart"
        aria-expanded={open}
        aria-busy={Boolean(busy)}
        disabled={disabled}
        onClick={openMenu}
        className="inline-flex h-11 min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C05A3A]/35 bg-[#FDF2EC] px-3 text-xs font-semibold text-[#9F452C] transition-colors hover:bg-[#FBE6DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:min-h-0"
      >
        <Share2 aria-hidden="true" className="size-3.5" />
        Share &amp; Export
        <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Share chart"
          style={mobileMenuTop === null ? undefined : { position: "fixed", top: mobileMenuTop, left: 16, right: 16 }}
          className="absolute right-0 top-full z-[80] mt-2 max-h-[calc(100dvh-2rem)] w-[min(19rem,calc(100vw-24px))] overflow-y-auto rounded-xl border border-stone-200 bg-white p-3 text-stone-900 shadow-[0_12px_28px_rgba(28,25,23,0.16)]"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#A9472A]" />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                role="switch"
                aria-checked={anonymous}
                onClick={() => updateAnonymous(!anonymous)}
                className="flex min-h-8 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40"
              >
                <span className="text-xs font-semibold">Hide name (Anonymous study)</span>
                <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${anonymous ? "bg-[#A9472A]" : "bg-stone-300"}`}>
                  <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${anonymous ? "translate-x-[18px]" : "translate-x-0.5"}`} />
                </span>
              </button>
              <p className="mt-0.5 text-[11px] text-stone-500">Notes are never shared</p>
            </div>
          </div>

          <div className="mt-3 space-y-1 border-t border-stone-100 pt-2">
            <button type="button" disabled={Boolean(busy)} onClick={() => void copyInteractiveLink()} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:opacity-60">
              {busy === "link" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-[#A9472A]" /> : status === "✓ Link copied" ? <Check aria-hidden="true" className="size-4 text-emerald-700" /> : <Link2 aria-hidden="true" className="size-4 text-[#A9472A]" />}
              {status === "✓ Link copied" ? "✓ Link copied" : "Copy interactive link"}
            </button>
            <button type="button" disabled={Boolean(busy)} onClick={() => void copyChartImage()} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:opacity-60">
              {busy === "image" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-[#A9472A]" /> : <Image aria-hidden="true" className="size-4 text-[#A9472A]" />}
              Copy chart image
            </button>
          </div>

          <div className="mt-2 grid grid-cols-3 divide-x divide-stone-200 border-t border-stone-100 pt-2">
            <button type="button" onClick={() => openExternal(`https://wa.me/?text=${encodeURIComponent(buildWhatsAppShareText(shareInput, shareUrl))}`)} className="min-h-9 px-1 text-[11px] font-semibold text-stone-700 transition-colors hover:text-[#A9472A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40">
              <MessageCircle aria-hidden="true" className="mx-auto mb-0.5 size-4" />
              WhatsApp
            </button>
            <button type="button" onClick={() => openExternal(buildTwitterShareUrl(shareInput, shareUrl))} className="min-h-9 px-1 text-[11px] font-semibold text-stone-700 transition-colors hover:text-[#A9472A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40">
              <Send aria-hidden="true" className="mx-auto mb-0.5 size-4" />
              X (Twitter)
            </button>
            {deviceShareAvailable ? (
              <button type="button" disabled={Boolean(busy)} title="Share via device…" aria-label="Share via device…" onClick={() => void shareViaDevice()} className="min-h-9 px-1 text-[11px] font-semibold text-stone-700 transition-colors hover:text-[#A9472A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:opacity-60">
                {busy === "device" ? <LoaderCircle aria-hidden="true" className="mx-auto mb-0.5 size-4 animate-spin" /> : <Share2 aria-hidden="true" className="mx-auto mb-0.5 size-4" />}
                More…
              </button>
            ) : (
              <span aria-hidden="true" className="min-h-9 px-1" />
            )}
          </div>
          {(onPdf || onPng) && <div className="mt-2 border-t border-stone-200 pt-2">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">DOWNLOAD</p>
            {onPdf && <button type="button" disabled={Boolean(busy)} onClick={() => void downloadReport("pdf")} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold transition-colors hover:bg-stone-50 disabled:opacity-60">
              {busy === "pdf" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-[#A9472A]" /> : <Share2 aria-hidden="true" className="size-4 text-[#A9472A]" />}
              <span><span className="block">Full Report (PDF)</span><span className="block text-[10px] font-normal text-stone-500">Active charts, Planetary Positions &amp; Vimshottari Dasha</span></span>
            </button>}
            {onPng && <button type="button" disabled={Boolean(busy)} onClick={() => void downloadReport("png")} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold transition-colors hover:bg-stone-50 disabled:opacity-60">
              {busy === "png" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-[#A9472A]" /> : <Image aria-hidden="true" className="size-4 text-[#A9472A]" />}
              <span><span className="block">Screen Image (PNG)</span><span className="block text-[10px] font-normal text-stone-500">Side-by-side active charts &amp; snapshot</span></span>
            </button>}
          </div>}
          {status && <p role="status" aria-live="polite" className={`mt-2 text-[11px] ${status.startsWith("✓") ? "text-emerald-700" : "text-rose-700"}`}>{status}</p>}
        </div>
      )}
    </div>
  );
}
