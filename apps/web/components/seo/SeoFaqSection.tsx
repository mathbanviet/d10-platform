import React from "react";
import { HelpCircle } from "lucide-react";

export interface SeoFaqItem {
  question: string;
  answer: string;
}

interface SeoFaqSectionProps {
  title: string;
  faqs: SeoFaqItem[];
  emitSchema?: boolean;
}

export default function SeoFaqSection({
  title,
  faqs,
  emitSchema = true,
}: SeoFaqSectionProps) {
  if (!faqs.length) return null;

  const faqJsonLd = emitSchema
    ? JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      })
    : null;

  return (
    <section
      aria-label="Câu hỏi thường gặp"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-3"
    >
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: faqJsonLd }}
        />
      )}
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <HelpCircle className="h-5 w-5 text-[#004d95] shrink-0" />
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
          {title}
        </h2>
      </div>
      <div className="divide-y divide-slate-100">
        {faqs.map((item, idx) => (
          <details
            key={item.question}
            className="group py-3"
            open={idx === 0}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm sm:text-[15px] font-bold text-slate-900 hover:text-[#004d95] transition">
              <span>{item.question}</span>
              <span className="text-xs font-extrabold text-slate-400 group-open:rotate-180 transition">
                ▼
              </span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
