# 2027 Seanscars homepage: One Night

The root route now uses the Dec. 16 One Night mockup: photographic hero,
teal-and-white storefront, Helvetica typography, three-step section, event
details, invitation and a tab-only optional hero crop preview. The photo is a
stand-in. The original Home component is still in the tree for reference.
The dedicated layout and styles are isolated from the rest of the app.

- **Design reference:** https://seanscars-one-night.thetitularrole.chatgpt.site
  (Sean's owner-only prototype, not a deployment of this branch).
- **Runtime:** `npm ci`, then `npm run dev:fake` so you can test without
  contacting the production Firebase project.
- **Homepage files:** `src/pages/oneNight/OneNightHome.tsx`,
  `OneNightHome.css`, and `home.webp` in the same directory. Replace the WebP
  with Sean's chosen photo; adjust `object-position` at desktop and mobile.
- **Routes:** RSVP, Info and History point to existing app routes. This branch
  changes only the homepage and does not include the separate RSVP draft.
  Preserve planner, guest data, votes and the current database configuration.
- **Event details:** Saturday, February 20, 2027, 4EYE Film Center. Doors and
  social hour at 6 p.m.; the show starts promptly at 7 p.m. and ends at 10.
  No separate RSVP checkbox for the social hour.
- **Next for Claude Code:** Continue on this branch. If integrating RSVP,
  inspect `origin/rsvp-2027-draft` first and bring over the Firestore-backed
  flow deliberately. Test with fake data and an emulator as appropriate.
  Do not put real RSVP data, addresses or unpublished photos in a public branch.
  Do not publish, merge to main, deploy Firestore rules or submit a live RSVP
  without Sean's approval.
