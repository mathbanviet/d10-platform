import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface BannerBreadcrumb {
  label: string;
  href?: string;
}

interface PageBannerProps {
  eyebrow?: string;
  title: string;
  description: string;
  breadcrumbs?: BannerBreadcrumb[];
  actions?: React.ReactNode;
  maxWidthClass?: string;
}

export default function PageBanner({
  eyebrow,
  title,
  description,
  breadcrumbs,
  actions,
  maxWidthClass = "max-w-[1350px]",
}: PageBannerProps) {
  return (
    <section className="bg-gradient-to-r from-[#005896] via-[#0072bc] to-[#0284c7] text-white relative overflow-hidden border-b border-[#005896]/30">
      <div
        className="absolute inset-0 opacity-12 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 85% 15%, rgba(255,255,255,0.65) 0%, transparent 42%), linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 28px 28px, 28px 28px",
        }}
      />

      <div
        className={`${maxWidthClass} mx-auto px-4 py-7 md:py-9 relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5`}
      >
        <div className="max-w-3xl space-y-2">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="flex flex-wrap items-center gap-1 text-xs text-sky-100/90 mb-1">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-sky-200/70" />}
                  {crumb.href ? (
                    <Link href={crumb.href} className="hover:text-white hover:underline">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-white">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}

          {eyebrow && (
            <div className="inline-flex items-center rounded-xs bg-white/15 border border-white/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
              {eyebrow}
            </div>
          )}

          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-sm md:text-[15px] text-sky-100 leading-relaxed">
            {description}
          </p>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </section>
  );
}
