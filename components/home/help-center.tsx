import Link from "next/link";
import { HELP_FAQS, TUTORIALS } from "@/lib/seo/help";

/** Help & FAQ: step-by-step tutorials for each part of the portal. Server- and client-renderable (no hooks). */
export default function HelpCenter() {
  const groups = [...new Set(HELP_FAQS.map((f) => f.group))];
  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-semibold tracking-wide sm:text-3xl">Help &amp; tutorials</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Step-by-step guides for every part of Project Celestia, and answers to common questions. Start with “Make your first kundli” — every other tool uses the birth details you enter there.</p>
        <nav aria-label="Tutorials" className="mt-4 flex flex-wrap gap-2 text-xs">
          {TUTORIALS.map((t) => <a key={t.id} href={`#${t.id}`} className="rounded-full border border-border px-3 py-1.5 hover:bg-muted">{t.title}</a>)}
          <a href="#faq" className="rounded-full border border-[#C05A3A]/40 bg-[#FDF2EC] px-3 py-1.5 font-semibold text-[#B44E2F]">FAQ</a>
        </nav>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        {TUTORIALS.map((t, i) => (
          <section key={t.id} id={t.id} className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Tutorial {i + 1}</p>
            <h2 className="mt-1 text-base font-semibold">{t.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.summary}</p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            {t.tips && <ul className="mt-3 space-y-1 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">{t.tips.map((tip) => <li key={tip}>💡 {tip}</li>)}</ul>}
            <Link href={t.path} className="mt-3 inline-flex text-sm font-semibold text-[#B44E2F] hover:underline">Open {t.title.replace(/^(Make|Read|Cast)\s+/, "").replace(/^your\s+/, "")} →</Link>
          </section>
        ))}
      </div>
      <section id="faq" className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Frequently asked questions</h2>
        {groups.map((g) => (
          <div key={g} className="mt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{g}</h3>
            <div className="mt-2 divide-y divide-border rounded-xl border border-border">
              {HELP_FAQS.filter((f) => f.group === g).map((f) => (
                <details key={f.q} className="group p-3">
                  <summary className="cursor-pointer list-none text-sm font-medium marker:hidden"><span className="mr-2 inline-block transition group-open:rotate-90">›</span>{f.q}</summary>
                  <p className="mt-2 pl-5 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
