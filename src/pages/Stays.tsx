import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { STAY_CATEGORIES, PROPERTIES, enquiryText } from '../data/services';
import { PropertyCard } from '../components/Cards';
import BookingWidget from '../components/BookingWidget';
import PageHeader from './PageHeader';
import { WhatsAppButton } from '../components/WhatsApp';
import { Reveal, SectionHead } from '../components/ui';

/** Varied card shapes so the listing reads like an editorial spread, not a grid of identical boxes. */
const SHAPE = ['lg:col-span-2 lg:row-span-2', '', '', 'lg:col-span-2', 'lg:col-span-2', 'lg:col-span-2'];

export default function Stays() {
  useEffect(() => { document.title = 'Hotels, Resorts & Homestays · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader eyebrow="Hotels & homestays" title="Find your" accent="perfect stay." tone="bg-lavender" img="/img/pokhara.jpg" imgAlt="Boats on Phewa Lake in Pokhara"
        text="Luxury and boutique hotels, lakeside resorts, family homestays and trekking lodges. Tell us where and when, and our team sends options that suit your trip and budget." />
      <BookingWidget initial="hotels" overlap={false} title="Hotel enquiry" />

      <section id="categories" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <SectionHead eyebrow="Where you could stay" tone="eyebrow-lavender" title="Choose your" accent="style of stay" text="Open a style to see where it’s found and what to ask for, then send us your dates." />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:auto-rows-[260px] lg:grid-cols-4">
          {STAY_CATEGORIES.map((c, k) => (
            <Reveal as="li" key={c.id} delay={k * 0.05} className={SHAPE[k] ?? ''}>
              <Link id={c.id} to={c.id === 'homestays' ? '/homestays' : `/stays/${c.id}`} className="group relative isolate flex h-full min-h-[260px] scroll-mt-28 flex-col justify-end overflow-hidden rounded-[28px] p-6 text-white shadow-card">
                {c.img && <img src={c.img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105 motion-reduce:transition-none" />}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                <span className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white text-ink opacity-90 transition group-hover:scale-110"><ArrowUpRight className="h-5 w-5" /></span>
                <h3 className={`font-display font-medium leading-tight ${k === 0 ? 'text-4xl' : 'text-2xl'}`}>{c.title}</h3>
                <p className={`mt-2 max-w-md text-sm leading-relaxed text-white/85 ${k === 0 ? '' : 'line-clamp-2'}`}>{c.text}</p>
                <p className="mt-3 text-xs font-semibold text-white/75">Best for: {c.bestFor}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <h2 className="font-display text-3xl font-medium text-ink sm:text-4xl">Partner properties</h2>
        {PROPERTIES.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{PROPERTIES.map((p) => <PropertyCard key={p.name} p={p} />)}</div>
        ) : (
          <div className="mt-6 flex flex-col items-start justify-between gap-5 rounded-[28px] bg-sky p-7 sm:flex-row sm:items-center sm:p-9">
            <p className="max-w-2xl text-ink-soft">We are adding our partner hotels and homestays to the website. Until then, send us your destination, dates and budget, and we will reply with hand-picked options and current prices.</p>
            <WhatsAppButton message={enquiryText('a hotel or homestay', { Destination: '', Dates: '', Guests: '', Budget: '' })} />
          </div>
        )}
        <p className="mt-6 text-sm text-muted">Looking for a family stay? <Link to="/homestays" className="font-semibold text-forest-deep underline underline-offset-4">Explore homestays</Link></p>
      </section>
    </div>
  );
}
