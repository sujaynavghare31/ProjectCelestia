import type { Metadata } from "next";
import Link from "next/link";
import { SEO_PAGES, SITE_NAME, SITE_URL, seoPage, type SeoPage } from "@/lib/seo/routes";

/** Page metadata (title, description, canonical, Open Graph, Twitter) for a public page. */
export function seoMetadata(path: string): Metadata {
  const page = seoPage(path);
  return {
    title: path === "/" ? { absolute: `${SITE_NAME} — ${page.title}` } : page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, siteName: SITE_NAME, title: `${page.title} | ${SITE_NAME}`, description: page.description, locale: "en_IN" },
    twitter: { card: "summary_large_image", title: `${page.title} | ${SITE_NAME}`, description: page.description },
  };
}

function JsonLd({ data }: { data: unknown }) {
  // eslint-disable-next-line react/no-danger
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function structuredData(page: SeoPage, faqs = page.faqs) {
  const url = `${SITE_URL}${page.path === "/" ? "" : page.path}`;
  const graph: unknown[] = [
    { "@type": "WebApplication", "@id": `${url}#app`, name: page.path === "/" ? SITE_NAME : `${page.h1} — ${SITE_NAME}`, url, description: page.description, applicationCategory: "LifestyleApplication", operatingSystem: "Any (web browser)", inLanguage: "en", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, publisher: { "@id": `${SITE_URL}#org` } },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL }, ...(page.path === "/" ? [] : [{ "@type": "ListItem", position: 2, name: page.h1, item: url }])] },
  ];
  if (faqs.length) graph.push({ "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  if (page.path === "/") {
    graph.push({ "@type": "Organization", "@id": `${SITE_URL}#org`, name: SITE_NAME, alternateName: "Project Celestia", url: SITE_URL, founder: [{ "@type": "Person", name: "Sujay Navghare" }, { "@type": "Person", name: "Ashutosh Vashishth" }] });
    graph.push({ "@type": "WebSite", "@id": `${SITE_URL}#website`, name: SITE_NAME, alternateName: "Project Celestia", url: SITE_URL, inLanguage: "en" });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** Readable text for the page (shown below the tools): what it does, how to use it, FAQs and related tools. */
export function SeoSection({ path }: { path: string }) {
  const page = seoPage(path);
  const related = SEO_PAGES.filter((p) => p.path !== path && p.path !== "/").slice(0, 16);
  return (
    <section aria-labelledby="page-guide-heading" className="mt-10 rounded-2xl border border-border bg-card/80 p-5 text-sm leading-relaxed text-muted-foreground shadow-sm sm:p-7">
      <JsonLd data={structuredData(page)} />
      <h1 id="page-guide-heading" className="font-serif text-xl font-semibold text-foreground sm:text-2xl">{page.h1}</h1>
      {page.intro.map((p) => <p key={p} className="mt-3 max-w-4xl">{p}</p>)}
      {page.howTo && (
        <>
          <h2 className="mt-5 text-base font-semibold text-foreground">How to use it</h2>
          <ol className="mt-2 max-w-4xl list-decimal space-y-1 pl-5">{page.howTo.map((s) => <li key={s}>{s}</li>)}</ol>
        </>
      )}
      <h2 className="mt-5 text-base font-semibold text-foreground">Frequently asked questions</h2>
      <dl className="mt-2 max-w-4xl space-y-3">
        {page.faqs.map((f) => <div key={f.q}><dt className="font-medium text-foreground">{f.q}</dt><dd className="mt-0.5">{f.a}</dd></div>)}
      </dl>
      <p className="mt-4">New here? See the <Link href="/help" className="font-medium text-[#B44E2F] hover:underline">Help &amp; tutorials</Link> for step-by-step guides.</p>
      <nav aria-label="More astrology tools" className="mt-5 border-t border-border pt-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em]">More free tools</h2>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">{related.map((p) => <li key={p.path}><Link href={p.path} className="hover:text-foreground hover:underline">{p.h1}</Link></li>)}</ul>
      </nav>
    </section>
  );
}
