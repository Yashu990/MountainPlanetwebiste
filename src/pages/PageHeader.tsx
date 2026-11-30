import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { wrap } from '../lib/portal';

/**
 * Page header for the service pages, travel-portal style: a flat blue band with breadcrumb,
 * bold title and a short line of text. When the search bar follows, the two bands join into one.
 * `tone`, `img`, `imgAlt` and `media` are accepted for compatibility with older pages but no longer shown.
 */
export default function PageHeader({ eyebrow, title, accent, text, children, crumbs }: { eyebrow: string; title: string; accent: string; text: string; tone?: string; img?: string; imgAlt?: string; children?: ReactNode; crumbs?: { label: string; to?: string }[]; media?: ReactNode }) {
  return (
    <section className="bg-gradient-to-r from-[#1A5FA8] via-[#2A7FCC] to-[#45AFE6] text-white">
      <div className={`${wrap} pb-5 pt-6 sm:pt-7`}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-white/75">
          <Link to="/" className="hover:text-white">Home</Link>
          {(crumbs ?? [{ label: eyebrow }]).map((c) => (
            <span key={c.label} className="inline-flex items-center gap-1">
              <ChevronRight className="h-3.5 w-3.5" />
              {c.to ? <Link to={c.to} className="hover:text-white">{c.label}</Link> : <span aria-current="page" className="font-semibold text-white">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="mt-2 max-w-3xl text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">
          {title} <span className="text-white/80">{accent}</span>
        </h1>
        <p className="mt-1.5 max-w-3xl text-[14.5px] leading-relaxed text-white/85">{text}</p>
        {children}
      </div>
    </section>
  );
}
