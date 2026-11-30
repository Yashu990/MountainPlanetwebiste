import { PortalHero, PortalOffers, PortalInfo, PortalPackages, PortalStories, PortalContactStrip, PortalQuickLinks } from '../components/home/HomePortal';
import { TopFlightRoutes, TrendingDestinations, FavouritePlacesToStay, HotelsForEveryMood, WhyBookWithUs, TravelGuides, HeritageRail, FestivalsRail } from '../components/portalSections';

/**
 * Home page in a travel-portal layout, in the same order as the big portals:
 * search → offers → top flight routes → info boxes → trending destinations → favourite places to stay →
 * hotels for every mood → holiday packages → travel guides → why book with us → stories → contact → quick links.
 */
export default function Home() {
  return (
    <div className="-mb-24 bg-white pb-4">
      <PortalHero />
      <PortalOffers />
      <TopFlightRoutes />
      <PortalInfo />
      <TrendingDestinations />
      <HeritageRail />
      <FavouritePlacesToStay />
      <HotelsForEveryMood />
      <PortalPackages />
      <FestivalsRail />
      <TravelGuides />
      <WhyBookWithUs />
      <PortalStories />
      <PortalContactStrip />
      <PortalQuickLinks />
    </div>
  );
}
