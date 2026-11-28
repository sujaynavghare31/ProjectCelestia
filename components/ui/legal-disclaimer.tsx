/** Legal disclaimer shown under prediction, longevity and horary windows. */
export function LegalDisclaimer({ topic = "general" }: { topic?: "general" | "longevity" | "health" }) {
  return (
    <aside role="note" aria-label="Disclaimer" className="rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-[11px] leading-relaxed text-stone-700 dark:border-amber-700/50 dark:bg-amber-950/20 dark:text-stone-300">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">Disclaimer &amp; terms of use</p>
      <ol className="list-decimal space-y-1 pl-4">
        <li>All readings, timings and indications on this page are generated automatically from traditional astrological rules. They are offered for educational, cultural and self-reflection purposes only and are <strong>not</strong> statements of fact or guarantees of any outcome.</li>
        <li>Nothing here is medical, psychological, legal, financial, fertility, career or relationship advice. It must not be used to diagnose, treat, prevent or delay treatment of any condition, or in place of advice from a qualified doctor, counsellor, lawyer or financial adviser. In any health emergency contact a doctor or emergency services immediately.</li>
        {(topic === "longevity" || topic === "health") && (
          <li><strong>Longevity and health indications are classical categories only.</strong> They do not predict the date, time, age or manner of death or illness, and no such prediction is made or implied. Do not make medical, insurance, legal or end-of-life decisions on this basis.</li>
        )}
        <li>Astrology is not a science recognised by medical or regulatory bodies; different methods, ayanamsas and birth-time errors can change results considerably.</li>
        <li>You use this information entirely at your own discretion and risk. To the fullest extent permitted by applicable law, the site, its owners, developers and contributors accept no liability for any loss, harm, decision or action arising from its use, and give no warranty, express or implied, as to its accuracy, completeness or fitness for any purpose.</li>
        <li>Users under 18 should use this page only with a parent or guardian.</li>
      </ol>
    </aside>
  );
}
