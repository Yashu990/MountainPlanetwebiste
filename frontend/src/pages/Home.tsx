import { ExploreTheWorld, PeaksAndTrails, TravelLoversExperiences, UnchartedJourneys } from '../components/home/HomeLiveSections';
import { PortalHero, PortalOffers, PortalInfo, PortalStories, PortalQuickLinks } from '../components/home/HomePortal';
import { TopFlightRoutes, FavouritePlacesToStay, HotelsForEveryMood, WhyBookWithUs, TravelGuides, HeritageRail, FestivalsRail } from '../components/portalSections';
import { TrendingDestinationsPastel, KailashPackages, SpecialYatra, NepalTourPackages, TalkToExpert } from '../components/yatraSections';

/**
 * Home page: travel-portal search and sections, plus pilgrimage sections
 * (trending destinations, Kailash Mansarovar, special yatra, Nepal tour packages, talk to an expert).
 */
export default function Home() {
  return (
    <div className="-mb-24 bg-white pb-4">
      <PortalHero />
      <PortalOffers />
      <ExploreTheWorld />
      <PeaksAndTrails />
      <TravelLoversExperiences />
      <UnchartedJourneys />
      <TrendingDestinationsPastel />
      <KailashPackages />
      <SpecialYatra />
      <NepalTourPackages />
      <TopFlightRoutes />
      <PortalInfo />
      <HeritageRail />
      <FavouritePlacesToStay />
      <HotelsForEveryMood />
      <FestivalsRail />
      <TalkToExpert />
      <TravelGuides />
      <WhyBookWithUs />
      <PortalStories />
      <PortalQuickLinks />
    </div>
  );
}
