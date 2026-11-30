import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CloudSun, Luggage, PlaneTakeoff, Globe2 } from 'lucide-react';
import BookingWidget from '../components/BookingWidget';
import PageHeader from './PageHeader';
import { FLIGHT_ROUTES } from '../data/services';
import { Reveal, SectionHead } from '../components/ui';

const tips = [
  { Icon: CloudSun, h: 'Mountain weather', p: 'Flights to Lukla and Jomsom fly in the morning and can be delayed by cloud or wind, so it is wise to keep a spare day after a trek.' },
  { Icon: Luggage, h: 'Baggage limits', p: 'Small mountain aircraft have tight baggage allowances. Ask us for the current limit for your route before you pack.' },
  { Icon: PlaneTakeoff, h: 'Ramechhap for Lukla', p: 'In busy seasons many Lukla flights depart from Ramechhap (Manthali), a drive from Kathmandu. Ask us about the road transfer.' },
  { Icon: Globe2, h: 'International connections', p: 'Tell us where you are flying from and we can help you plan arrival and departure dates around your trip.' },
];

export default function Flights() {
  const [params] = useSearchParams();
  const prefill: Record<string, string> = {};
  if (params.get('from')) prefill.From = params.get('from')!.slice(0, 60);
  if (params.get('to')) prefill.To = params.get('to')!.slice(0, 60);
  useEffect(() => { document.title = 'Flights · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader eyebrow="Flights" title="Fly in," accent="fly higher." tone="bg-sky" img="/img/heli.jpg" imgAlt="A helicopter above Himalayan peaks"
        text="Domestic mountain flights, short hops between cities and help with international connections. Send your route and dates and our team checks schedules and fares with the airlines." />
      <BookingWidget key={`${prefill.From ?? ''}-${prefill.To ?? ''}`} initial="flights" overlap={false} prefill={prefill} title="Flight enquiry" />

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <SectionHead eyebrow="Domestic routes" tone="eyebrow-blue" title="Where we can" accent="fly you" text="Routes we regularly arrange. These are not live schedules: availability, times and fares are confirmed by our team." />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FLIGHT_ROUTES.map((r, k) => (
            <Reveal as="li" key={r.from + r.to} delay={k * 0.05}>
              <Link to={`/flights?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="group flex h-full flex-col rounded-[26px] bg-white p-6 shadow-card ring-1 ring-line transition hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-center justify-between font-mono text-2xl font-bold tracking-wider text-ink">
                  <span>{r.fromCode}</span>
                  <span className="relative mx-3 h-px flex-1 bg-line"><PlaneTakeoff className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 bg-white px-0.5 text-sky-deep transition group-hover:translate-x-2" /></span>
                  <span>{r.toCode}</span>
                </div>
                <b className="mt-4 text-ink">{r.from} to {r.to}</b>
                <p className="mt-1 text-sm leading-relaxed text-muted">{r.note}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-sky-deep">Request this route <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 rounded-[34px] bg-canvas p-5 sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
          {tips.map(({ Icon, h, p }) => (
            <div key={h} className="rounded-[24px] bg-white p-5 ring-1 ring-line">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky text-sky-deep"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold text-ink">{h}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{p}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
