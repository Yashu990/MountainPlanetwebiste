import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, MapPin, Sparkles, MessageCircle } from 'lucide-react';
import { tours, CONTACT } from '../data/tours';
import { WHATSAPP_DISPLAY, waLink } from '../data/services';
import { useStore } from '../lib/store';
import { PageBand } from '../components/portal';
import EnquiryForm from '../components/EnquiryForm';
import { WhatsAppIcon } from '../components/BookingWidget';

export default function Plan() {
  const [params] = useSearchParams();
  const { setAgentOpen } = useStore();
  const initial = useMemo(() => (params.get('tour') ?? '').split(',').filter((s) => tours.some((t) => t.slug === s)), [params]);
  const msg = (params.get('msg') ?? '').slice(0, 1500);
  useEffect(() => { document.title = 'Plan a Trip · Mountain Planet Nepal'; }, []);

  return (
    <>
    <PageBand
      title={<>Let’s craft <span className="text-white/80">your journey</span></>}
      sub="Tell us a little about your dream trip. It’s free and there’s no obligation: you get a personalised itinerary and price from our Kathmandu team."
      crumbs={[{ label: 'Plan a trip' }]}
      img="/img/annapurna.jpg"
    />
    <div className="mx-auto grid w-full max-w-[1220px] gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[1fr_360px]">
      <div>
        <div><EnquiryForm key={msg + initial.join()} initialMessage={msg} initialTrips={initial} showTrips /></div>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
        <div className="overflow-hidden rounded-[28px] bg-canvas text-ink ring-1 ring-line">
          <img src="/img/annapurna.jpg" alt="" className="h-40 w-full object-cover" />
          <div className="space-y-4 p-6 text-sm">
            <h2 className="font-display text-xl font-medium">Contact Mountain Planet</h2>
            <p className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-forest" /> {CONTACT.address}</p>
            <p className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-forest" /> <a href={`mailto:${CONTACT.email}`} className="[overflow-wrap:anywhere] hover:text-forest-deep">{CONTACT.email}</a></p>
            <p className="flex gap-3"><WhatsAppIcon className="h-5 w-5 shrink-0 text-[#1DA851]" /> <a href={waLink('Hello Mountain Planet Nepal, I would like to plan a trip.')} target="_blank" rel="noreferrer" className="hover:text-forest-deep">{WHATSAPP_DISPLAY}</a></p>
            <p className="flex gap-3"><MessageCircle className="h-5 w-5 shrink-0 text-forest" /> WhatsApp is usually the quickest way to reach us.</p>
          </div>
        </div>
        <button onClick={() => setAgentOpen(true)} className="flex w-full items-center gap-4 rounded-3xl bg-white p-5 text-left ring-1 ring-line transition hover:ring-forest/40">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sage text-forest-deep"><Sparkles className="h-6 w-6" /></span>
          <span>
            <b className="block">Need ideas first?</b>
            <span className="text-sm text-muted">Planet AI matches trips to your days and budget.</span>
          </span>
        </button>
      </aside>
    </div>
    </>
  );
}
