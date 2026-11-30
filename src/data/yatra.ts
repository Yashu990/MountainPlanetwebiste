/**
 * Pilgrimage ("yatra") packages: Kailash Mansarovar and special yatras within Nepal.
 *
 * PLEASE REVIEW BEFORE GOING LIVE: these are sample itineraries written from the usual routes
 * operators run from the Nepal side. Confirm nights, routes and inclusions with your team, and add
 * a `price` (USD per person) when you want to show one; until then cards say "Price on request".
 * Kailash Mansarovar trips depend on Tibet permits issued each season.
 */

export interface YatraPackage {
  slug: string;
  group: 'kailash' | 'special';
  title: string;
  nights: number;
  days: number;
  /** Key of a credited photo in photoCredits.ts */
  photo: string;
  /** Three short highlights shown on the card */
  highlights: [string, string, string];
  /** e.g. "Kathmandu (2N) → Kerung (1N) → Mansarovar (2N)" */
  route: string;
  /** Longer description for the detail page */
  about: string;
  /** Day-by-day outline for the detail page */
  outline: string[];
  price?: number;
}

export const YATRA_PACKAGES: YatraPackage[] = [
  // ---------------------------------------------------------------- Kailash Mansarovar
  {
    slug: 'kailash-mansarovar-by-road-kerung',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra 2027 by Road via Kerung',
    nights: 13, days: 14,
    photo: 'lake-manasarovar',
    highlights: ['Holy dip at Mansarovar Lake', '3-day Kailash parikrama over Drolma La', 'Pashupatinath darshan in Kathmandu'],
    route: 'Kathmandu (2N) → Kerung (1N) → Saga (1N) → Mansarovar (2N) → Darchen',
    about: 'The classic overland yatra from Kathmandu across the Kerung border into Tibet, with time to acclimatise on the way, a puja at Lake Mansarovar and the three-day parikrama around Mount Kailash.',
    outline: ['Arrive in Kathmandu, Pashupatinath darshan', 'Kathmandu: permits and briefing', 'Drive to Kerung (Tibet border)', 'Drive to Saga', 'Drive to Lake Mansarovar, holy dip and puja', 'Rest and acclimatisation at Mansarovar', 'Drive to Darchen, start of parikrama', 'Parikrama day 1 to Dirapuk', 'Parikrama day 2 over Drolma La to Zuthulpuk', 'Parikrama day 3 to Darchen, drive to Saga', 'Drive back towards Kerung', 'Cross to Nepal, drive to Kathmandu', 'Kathmandu: rest and farewell', 'Departure'],
  },
  {
    slug: 'kailash-mansarovar-by-helicopter-simikot',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra 2027 by Helicopter via Simikot',
    nights: 10, days: 11,
    photo: 'mount-kailash',
    highlights: ['Helicopter Simikot → Hilsa', 'Less road travel, more time at Kailash', 'Puja at Mansarovar Lake'],
    route: 'Kathmandu (1N) → Nepalgunj (1N) → Simikot (1N) → Purang (2N) → Mansarovar (1N) → Darchen',
    about: 'A shorter route through far-west Nepal: flights to Nepalgunj and Simikot, a helicopter hop to the Hilsa border, then on to Purang, Lake Mansarovar and the Kailash parikrama.',
    outline: ['Arrive in Kathmandu', 'Fly to Nepalgunj', 'Fly to Simikot', 'Helicopter to Hilsa, drive to Purang (Taklakot)', 'Acclimatisation day in Purang', 'Drive to Lake Mansarovar, holy dip and puja', 'Drive to Darchen, parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, drive to Purang', 'Return via Hilsa and Simikot to Nepalgunj', 'Fly to Kathmandu, departure'],
  },
  {
    slug: 'kailash-mansarovar-ex-nepalgunj',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra 2027 by Helicopter ex Nepalgunj',
    nights: 8, days: 9,
    photo: 'simikot',
    highlights: ['Starts at the Nepalgunj border (easy from Lucknow)', 'Helicopter over the Humla hills', 'Kailash parikrama with local guides'],
    route: 'Nepalgunj (1N) → Simikot (1N) → Purang (2N) → Mansarovar (1N) → Darchen',
    about: 'Designed for pilgrims arriving overland from India: the yatra begins in Nepalgunj, then flies to Simikot and continues by helicopter and road to Mansarovar and Kailash.',
    outline: ['Arrive in Nepalgunj', 'Fly to Simikot', 'Helicopter to Hilsa, drive to Purang', 'Acclimatisation in Purang', 'Lake Mansarovar, holy dip and puja', 'Darchen, parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, return to Purang', 'Return to Nepalgunj'],
  },
  {
    slug: 'kailash-aerial-darshan',
    group: 'kailash',
    title: 'Kailash Mansarovar Aerial Darshan',
    nights: 2, days: 3,
    photo: 'kailash-aerial',
    highlights: ['Mountain flight with views of Mount Kailash', 'No trekking and no Tibet permit', 'Hotel stay in Nepalgunj'],
    route: 'Nepalgunj (2N) → Kailash darshan flight → Nepalgunj',
    about: 'For pilgrims who cannot make the full yatra: a seasonal mountain flight from Nepalgunj with views towards Mount Kailash and Mansarovar, returning the same day. Flights run in season and depend on the weather.',
    outline: ['Arrive in Nepalgunj', 'Early-morning Kailash darshan flight, return to Nepalgunj', 'Departure'],
  },
  {
    slug: 'kailash-mansarovar-with-muktinath',
    group: 'kailash',
    title: 'Kailash Mansarovar with Muktinath Dham',
    nights: 15, days: 16,
    photo: 'kailash-kora',
    highlights: ['Two of the holiest yatras in one trip', 'Muktinath’s 108 water spouts', 'Full Kailash parikrama'],
    route: 'Kathmandu (2N) → Pokhara (1N) → Jomsom (1N) → Muktinath → Kathmandu → Kerung → Mansarovar → Darchen',
    about: 'Combines Muktinath Dham in Mustang with the overland Kailash Mansarovar Yatra, with acclimatisation built in by visiting Muktinath first.',
    outline: ['Arrive in Kathmandu', 'Kathmandu temples', 'Fly to Pokhara', 'Fly to Jomsom', 'Muktinath darshan, return to Jomsom', 'Fly to Pokhara and Kathmandu', 'Drive to Kerung', 'Drive to Saga', 'Lake Mansarovar', 'Rest at Mansarovar', 'Parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, drive towards Kerung', 'Drive to the border', 'Return to Kathmandu', 'Departure'],
  },

  // ---------------------------------------------------------------- special yatra within Nepal
  {
    slug: 'muktinath-by-helicopter',
    group: 'special',
    title: 'Muktinath Dham by Helicopter ex Kathmandu',
    nights: 0, days: 1,
    photo: 'muktinath-temple-close',
    highlights: ['Darshan and the 108 water spouts', 'Same-day return to Kathmandu', 'Views of Dhaulagiri and Annapurna'],
    route: 'Kathmandu → Muktinath → Kathmandu',
    about: 'A one-day helicopter yatra to Muktinath, sacred to both Hindus and Buddhists, ideal for pilgrims short on time. Helicopter flights depend on the weather.',
    outline: ['Early helicopter from Kathmandu, darshan at Muktinath, return to Kathmandu'],
  },
  {
    slug: 'muktinath-yatra',
    group: 'special',
    title: 'Muktinath Dham Yatra by Flight & Jeep',
    nights: 4, days: 5,
    photo: 'muktinath',
    highlights: ['Scenic flights to Pokhara and Jomsom', 'Darshan at Muktinath temple', 'Lakeside evening in Pokhara'],
    route: 'Kathmandu (1N) → Pokhara (1N) → Jomsom (1N) → Muktinath → Pokhara (1N)',
    about: 'The comfortable way to Muktinath: flights to Pokhara and Jomsom, a jeep ride up the Kali Gandaki valley and time at the temple.',
    outline: ['Arrive in Kathmandu', 'Fly to Pokhara', 'Fly to Jomsom, jeep to Muktinath, darshan', 'Return to Pokhara', 'Fly to Kathmandu, departure'],
  },
  {
    slug: 'pashupatinath-kathmandu-darshan',
    group: 'special',
    title: 'Pashupatinath & Kathmandu Temple Darshan',
    nights: 2, days: 3,
    photo: 'pashupatinath',
    highlights: ['Evening aarti at Pashupatinath', 'Budhanilkantha and Dakshinkali', 'Swayambhunath and Boudhanath'],
    route: 'Kathmandu (2N)',
    about: 'The holiest temples of the Kathmandu Valley in three easy days, with time for the evening aarti on the Bagmati at Pashupatinath.',
    outline: ['Arrive, evening aarti at Pashupatinath', 'Budhanilkantha, Dakshinkali, Swayambhunath and Boudhanath', 'Departure'],
  },
  {
    slug: 'janakpur-dham-yatra',
    group: 'special',
    title: 'Janakpur Dham Yatra',
    nights: 2, days: 3,
    photo: 'janaki-mandir',
    highlights: ['Darshan at Janaki Mandir', 'Ram Mandir and sacred ponds', 'Mithila art villages'],
    route: 'Kathmandu → Janakpur (2N)',
    about: 'The birthplace of Sita: Janaki Mandir, Ram Mandir, the town’s sacred ponds and a visit to the Mithila painting tradition.',
    outline: ['Fly or drive to Janakpur, evening aarti at Janaki Mandir', 'Ram Mandir, ponds and Mithila art village', 'Return'],
  },
  {
    slug: 'lumbini-yatra',
    group: 'special',
    title: 'Lumbini: Birthplace of the Buddha',
    nights: 2, days: 3,
    photo: 'maya-devi-temple',
    highlights: ['Maya Devi Temple and the sacred garden', 'Ashoka Pillar', 'Monasteries of many countries'],
    route: 'Kathmandu → Bhairahawa → Lumbini (2N)',
    about: 'A calm pilgrimage to the Buddha’s birthplace, with time in the sacred garden and the international monastic zone.',
    outline: ['Fly to Bhairahawa, drive to Lumbini', 'Maya Devi Temple, Ashoka Pillar and monasteries', 'Return'],
  },
  {
    slug: 'manakamana-darshan',
    group: 'special',
    title: 'Manakamana Darshan by Cable Car',
    nights: 0, days: 1,
    photo: 'manakamana',
    highlights: ['Cable car above the Trishuli river', 'Darshan of the wish-granting goddess', 'Easy day trip from Kathmandu'],
    route: 'Kathmandu → Kurintar → Manakamana → Kathmandu',
    about: 'A popular day yatra to the hilltop Manakamana temple, reached by cable car from the Trishuli valley.',
    outline: ['Drive to Kurintar, cable car to Manakamana, darshan, return'],
  },
  {
    slug: 'gosaikunda-janai-purnima',
    group: 'special',
    title: 'Gosaikunda Yatra for Janai Purnima',
    nights: 6, days: 7,
    photo: 'gosaikunda',
    highlights: ['Holy bath at Gosaikunda lake', 'Janai Purnima festival on the trail', 'Mountain views of Langtang'],
    route: 'Kathmandu (1N) → Dhunche (1N) → Sing Gompa (1N) → Gosaikunda (1N) → Dhunche',
    about: 'A trekking pilgrimage to the sacred alpine lake of Gosaikunda, timed for the Janai Purnima full moon when thousands of pilgrims gather.',
    outline: ['Arrive in Kathmandu', 'Drive to Dhunche', 'Trek to Sing Gompa', 'Trek to Gosaikunda', 'Janai Purnima at the lake', 'Trek down to Dhunche', 'Drive to Kathmandu'],
  },
  {
    slug: 'maha-shivaratri-pashupatinath',
    group: 'special',
    title: 'Maha Shivaratri at Pashupatinath',
    nights: 3, days: 4,
    photo: 'maha-shivaratri',
    highlights: ['The night of Shiva at Pashupatinath', 'Sadhus and pilgrims from across South Asia', 'Kathmandu temple darshan'],
    route: 'Kathmandu (3N)',
    about: 'Be at Pashupatinath for Maha Shivaratri, the biggest night of the year at Nepal’s holiest Shiva temple.',
    outline: ['Arrive in Kathmandu', 'Kathmandu temples', 'Maha Shivaratri at Pashupatinath', 'Departure'],
  },
];

export const KAILASH_INTRO =
  'Journey to Mount Kailash and Lake Mansarovar, the sacred abode of Lord Shiva, from the Nepal side. Choose the overland route through Kerung, a shorter helicopter route through Simikot, a yatra starting at the Nepalgunj border, or an aerial darshan flight. Our Kathmandu team arranges permits, hotels, transport, guides and pujas, and plans every yatra around your dates and pace.';

export const SPECIAL_YATRA_INTRO =
  'Nepal is a land of pilgrimage: Pashupatinath, Muktinath, Janaki Mandir, Lumbini, Manakamana and the sacred lake of Gosaikunda draw devotees from across the world. These special yatras take you to Nepal’s holiest places in comfort, with darshan, aarti and festival dates planned around you.';
