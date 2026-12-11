import type { Category } from './tours';

/** Activity types shown on the home page and the Activities page, with a representative photo. */
export const ACTIVITY_TYPES: { cat: Category; title: string; text: string; img: string }[] = [
  { cat: 'Trekking', title: 'Trekking', text: 'Teahouse trails to Everest, Annapurna, Langtang and Manaslu.', img: '/img/ebc.jpg' },
  { cat: 'Culture', title: 'Sightseeing & culture', text: 'Durbar Squares, stupas, Newar towns and sacred Lumbini.', img: '/img/bhaktapur.jpg' },
  { cat: 'Wildlife', title: 'Wildlife safari', text: 'Rhinos by jeep and canoe in Chitwan National Park.', img: '/img/chitwan.jpg' },
  { cat: 'Adventure', title: 'Adventure', text: 'Paragliding over Phewa Lake and white-water rafting.', img: '/img/paragliding.jpg' },
  { cat: 'Peak Climbing', title: 'Peak climbing', text: 'A first Himalayan summit with experienced climbing guides.', img: '/img/climb.jpg' },
  { cat: 'Heli Tours', title: 'Helicopter tours', text: 'Fly to the foot of Everest and back in a morning.', img: '/img/heli.jpg' },
];
