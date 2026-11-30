import { Link } from 'react-router-dom';
import BookingWidget from '../components/BookingWidget';
import HeroSlider from '../components/HeroSlider';
import HomeDestinations from '../components/home/HomeDestinations';
import HomePackages from '../components/home/HomePackages';
import { HomeHotels, HomeHomestays } from '../components/home/HomeStays';
import { HomeCars, HomeFlights } from '../components/home/HomeTransport';
import { HomeActivities } from '../components/home/HomeExperiences';
import { HomeAbout, HomeWhyUs, HomeStories, HomeEnquiry } from '../components/home/HomeTrust';
import { SERVICES } from '../data/services';
import { SERVICE_ICON } from '../components/Cards';

/** Quick links to every service, just under the search panel. */
function ServiceStrip() {
  const anchor: Record<string, string> = { flights: '/#flights', hotels: '/#stays', homestays: '/#homestays', packages: '/#packages', cars: '/#cars', tours: '/#experiences' };
  const label: Record<string, string> = { flights: 'Flights', hotels: 'Hotels', homestays: 'Homestays', packages: 'Packages', cars: 'Car Rentals', tours: 'Activities' };
  return (
    <nav aria-label="Our travel services" className="mx-auto mt-8 max-w-6xl px-4 sm:px-6">
      <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-6 sm:gap-3 sm:overflow-visible sm:px-0">
        {SERVICES.map((s) => {
          const Icon = SERVICE_ICON[s.id];
          return (
            <li key={s.id} className="shrink-0">
              <Link to={anchor[s.id] ?? s.to} className="group flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-ink ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card hover:ring-forest/30 sm:flex-col sm:gap-2 sm:px-2 sm:py-4 sm:text-center">
                <Icon className="h-5 w-5 text-forest transition group-hover:scale-110" />
                <span className="whitespace-nowrap">{label[s.id]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Home() {
  return (
    <div className="-mb-24">
      <HeroSlider />
      <BookingWidget />
      <ServiceStrip />
      <HomeDestinations />
      <HomePackages />
      <HomeHotels />
      <HomeHomestays />
      <HomeCars />
      <HomeFlights />
      <HomeActivities />
      <HomeAbout />
      <HomeWhyUs />
      <HomeStories />
      <HomeEnquiry />
    </div>
  );
}
