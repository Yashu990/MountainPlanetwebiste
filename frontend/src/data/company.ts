/**
 * Company profile used by the About page and the home page trust sections.
 *
 * ONLY put verified facts here. Optional fields are hidden on the website while they are empty,
 * so nothing is shown that the company has not confirmed.
 */
export const COMPANY = {
  name: 'Mountain Planet Nepal',
  tagline: 'Heaven is a myth, Himalayas are real',
  base: 'Kathmandu, Nepal',
  /** e.g. '2012'. Shown as "Since 2012" when filled in. */
  founded: '',
  /** e.g. 'Nepal Tourism Board licence no. 1234'. Shown in the About page when filled in. */
  registration: '',
  /** Memberships you can prove, e.g. ['TAAN', 'NATTA']. Shown as badges when filled in. */
  memberships: [] as string[],
};

/** What the company does, in its own words (from the existing website copy). */
export const STORY = {
  intro:
    'Mountain Planet Nepal is a Kathmandu-based trekking, tour and travel company. From first-time hikers on Poon Hill to climbers chasing a first 6,000 m summit, from families on a Pokhara holiday to travellers exploring the temples of Janakpur, we plan and run the whole trip with one local team.',
  belief: 'We believe heaven might be a myth, but the Himalayas are real, and everyone deserves to stand among them.',
  mission: 'To design journeys that are safe, personal and connected to the people and cultures of Nepal.',
  vision: 'To be the one travel partner visitors trust for everything in Nepal and the Himalaya, from the first idea to the flight home.',
};
