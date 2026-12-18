// Guest-facing facts shared by Home, About and RSVP, worded like the printed
// invitation. The brunch and after party are asked about for the head count;
// their details are still open.
export const currentSharemony = {
  season: '2027',
  title: 'The 7th Annual Award Sharemony',
  day: 'Saturday, February 20, 2027',
  isoDay: '2027-02-20',
  doors: '6 p.m.',
  start: '7 p.m.',
  end: '10 p.m.',
  /** Short form for the hero and the RSVP sidebar. */
  schedule: 'Doors 6 p.m. · Awards 7–10 p.m.',
  /** The social hour is part of the event, so one RSVP covers it. */
  arrival: 'Doors open at 6 p.m. for the social hour. The awards start promptly at 7 p.m.',
  runsUntil: 'The show runs until 10 p.m.',
  /** Asked on the RSVP form for the head count; details still being worked out. */
  afterParty: '10 p.m.',
  brunchDay: 'Sunday, February 21',
  rsvpBy: 'January 23',
  concessions: 'Drinks and light bites will be available for purchase.',
  venue: '4EYE Film Center',
  area: 'Southwest Waterfront, DC',
  address: '340 Maple Drive SW, Washington, DC 20024',
  venueGuide: 'https://4eyefilmcenter.org/visit/',
  directions: 'https://www.google.com/maps/search/?api=1&query=4EYE+Film+Center%2C+340+Maple+Drive+SW%2C+Washington%2C+DC+20024',
  dress: 'Flashy, fancy, fun. Wear whatever makes you feel red-carpet ready.',
} as const;
