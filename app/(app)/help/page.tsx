import type { Metadata } from "next";
import { HELP_FAQS, TUTORIALS } from "@/lib/seo/help";
import { SITE_NAME, SITE_URL } from "@/lib/seo/routes";

export const metadata: Metadata = {
  title: "Help & Tutorials — How to use Project Celestia",
  description: "Step-by-step tutorials for every Project Celestia tool — kundli, panchang and muhurat, Jamakkol, KP horary, Jaimini, Nadi birth-time rectification, dashas, predictions, numerology and kundli milan — plus frequently asked questions.",
  alternates: { canonical: "/help" },
  openGraph: { type: "website", url: "/help", siteName: SITE_NAME, title: "Help & Tutorials | Project Celestia", description: "Step-by-step guides for every Project Celestia tool, with FAQs." },
};

// The tutorials themselves are shown by the portal's Help view (same page); this adds the structured data.
export default function HelpPage() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "FAQPage", mainEntity: HELP_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      ...TUTORIALS.map((t) => ({ "@type": "HowTo", name: t.title, description: t.summary, url: `${SITE_URL}/help#${t.id}`, step: t.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })) })),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
