import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

/** Soft-coloured page header used by the service pages. */
export default function PageHeader({ eyebrow, title, accent, text, tone = 'bg-cream', img, imgAlt = '', children, crumbs, media }: { eyebrow: string; title: string; accent: string; text: string; tone?: string; img?: string; imgAlt?: string; children?: ReactNode; crumbs?: { label: string; to?: string }[]; media?: ReactNode }) {
  return (
    <section className="px-3 pt-3 sm:px-4 sm:pt-4">
      <div className={`topo mx-auto grid max-w-[1440px] items-center gap-10 overflow-hidden rounded-[32px] px-5 py-10 sm:rounded-[44px] sm:px-10 sm:py-12 lg:grid-cols-[1.1fr_1fr] lg:px-12 lg:py-14 ${tone}`}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}>
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-sm text-muted">
            <Link to="/" className="hover:text-ink">Home</Link>
            {(crumbs ?? [{ label: eyebrow }]).map((c) => (
              <span key={c.label} className="inline-flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" />{c.to ? <Link to={c.to} className="hover:text-ink">{c.label}</Link> : <span aria-current="page" className="font-semibold text-ink-soft">{c.label}</span>}</span>
            ))}
          </nav>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-5 font-display text-[44px] font-medium leading-[1.03] tracking-tight text-ink sm:text-6xl">
            {title} <em className="block font-normal italic text-forest-deep">{accent}</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{text}</p>
          {children}
        </motion.div>
        {media ?? (img && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }} className="hidden overflow-hidden rounded-[32px] shadow-lift lg:block">
            <img src={img} alt={imgAlt} className="kenburns aspect-[5/4] w-full object-cover" />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
