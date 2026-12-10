import type { ReactNode } from "react";

export default function TwinInfoStrip({
  ariaLabel,
  title,
  meta,
  children,
}: {
  ariaLabel: string;
  title: string;
  meta: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={ariaLabel}
      className="mt-3 flex min-h-[84px] w-full flex-col justify-between rounded-xl border border-stone-200/80 bg-stone-50/50 px-4 py-3"
    >
      <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase leading-3 tracking-wider text-stone-600">{title}</h2>
        {meta}
      </div>
      {children}
    </section>
  );
}
