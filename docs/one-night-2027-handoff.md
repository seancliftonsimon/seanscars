# 2027 Seanscars homepage: One Night

The root route uses the Dec. 16 One Night mockup's layout, teal palette and
Helvetica typography. Below the hero comes "You can't see everything." (the
Sharemony helps you pick which 2026 winners to catch up on), then the printed
invitation's core facts ("You and a guest are cordially invited", date, venue,
dress code, RSVP by January 23), a simple timeline of the evening, and the
presenter sign-up pitch, with no eyebrow labels and no show menu. The
footer's photo-preview tool is removed; the footer reads "Not affiliated with
Theranos." The hero is
Sean's transparent-background portrait (`hero-host.webp`, cropped above the
waist) on deep teal, with "Revolutionizing movies. One little award at a
time." and an RSVP button. Every RSVP link and button goes straight to `#/rsvp`. The original Home component is still in the tree for reference.
The dedicated layout and styles are isolated from the rest of the app.

- **Design reference:** https://seanscars-one-night.thetitularrole.chatgpt.site
  (Sean's owner-only prototype, not a deployment of this branch).
- **Runtime:** `npm ci`, then `npm run dev:fake` so you can test without
  contacting the production Firebase project.
- **Homepage files:** `src/pages/oneNight/OneNightHome.tsx`,
  `OneNightHome.css`, and `hero-host.webp` in the same directory. The
  `.photo-hero--cutout` rules at the end of `OneNightHome.css` place the
  portrait bottom-right and cap its width so the raised hand stays clear of
  the headline; on phones it sits above the text and fades out. The earlier
  stand-in photo (`home.webp`) is removed.
- **Shared shell:** `OneNightLayout.tsx` (shadow root, top bar with Home,
  About, Hall of Fame, Past songs and RSVP, footer) wraps every public 2027
  page: Home, About (`/info`, `OneNightAbout.tsx`/`.css`), Hall of Fame, Past
  songs and RSVP. `EveningTimeline.tsx` is the
  6 p.m. → 7 p.m. → 10 p.m. → Sunday timeline used on Home and About. The old
  `src/pages/Info.tsx` is removed; its Sharemony and Seanscars copy now lives
  on the About page. Hall of Fame (`/hall-of-fame`, `OneNightHallOfFame.tsx`)
  and Past songs (`/media`, `OneNightSongs.tsx`) share `OneNightArchive.css`
  and replace the old pages. The empty Past winners page (`/history`) is
  removed for now.
  Preserve planner, guest data, votes and the current database configuration.
- **Wording:** follow the printed invitation (Social Hour 6–7, Award Show
  7–10, "Flashy, fancy, fun", "Drinks and light bites will be available for
  purchase", "Want to present awards of your own? Sign up when you RSVP!").
- **Event details:** Saturday, February 20, 2027, 4EYE Film Center. Doors and
  social hour at 6 p.m.; the show starts promptly at 7 p.m. and ends at 10.
  No separate RSVP checkbox for the social hour.
- **Next for Claude Code:** Continue on this branch. If integrating RSVP,
  inspect `origin/rsvp-2027-draft` first and bring over the Firestore-backed
  flow deliberately. Test with fake data and an emulator as appropriate.
  Do not put real RSVP data, addresses or unpublished photos in a public branch.
  Do not publish, merge to main, deploy Firestore rules or submit a live RSVP
  without Sean's approval.

## Watchlist

`/watchlist` (`OneNightWatchlist.tsx`): guests mark 2026 films Seen or Want to
see, eight to a page (`WatchlistReview.tsx`; three "None on this page" taps in a
row offer to skip to the end). They finish on a count, a genre chart (one orb per film) and a
card (`watchlistCard.ts`) with the same chart and every film, growing as tall as
it needs. The list lives in the browser (`localStorage`,
`seanscars:watchlist:2026`). `WatchlistPromo.tsx` advertises it on the homepage.

- **Ordering:** a new browser reads this season's submitted selections using the
  Firestore REST query in `src/services/watchlistPopularity.ts`, projected to
  `seen` and `want` only. It ranks films by seen count, then want count, then
  original editorial order. The ordered IDs are saved locally once, so page
  numbers stay stable for returning guests (including pre-update saves).
  On a refused/slow/offline read, the curated order is used. No picks, names,
  emails or counts are added to any public-facing display; no rules changes or
  extra writes are needed.


- **Sending:** the card asks for a name (email optional) and saves the picks to
  Firestore `watchlists/{id}` (`src/services/watchlistSubmit.ts`), one record per
  browser. Until then the page shows only the card's torn-off top. The RSVP
  thank-you links to the watchlist for guests who are coming and haven't sent
  one. Later changes update that record. If a send fails, the guest can still
  take the card.
- **Review:** planner → Ideas → Guest picks (`GuestPicksView.tsx`,
  `logic/guestPicks.ts`).
- **Rules:** `watchlists` must be in the live Firestore rules (`firestore.rules`
  has it) or every send is refused. Like `rsvps`, it is readable by anyone with
  the project config; Sean chose this on Dec. 22, 2026. Deleting a record is done
  in the Firebase console.
- **Film list:** `src/data/films2026.json`. Add, remove or reorder freely, but
  never change or reuse an `id`: saved lists refer to it. `released` is the US
  date, or `""` when none is confirmed. Each film has one main `genre`.
- **Order:** reach plus prestige, worked out on Dec. 22, 2026. Reach is US box
  office on a log scale (Box Office Mojo), up to 100. Prestige adds up to 60 for
  mentions on Wikipedia's Golden Globe, Critics' Choice, Spirit, Gotham, National
  Board of Review, LA critics and Oscars pages, and for IndieWire's critics poll.
  Streaming and unreleased films have no gross, so the well-known ones have a
  reach set by hand and the rest sit near the bottom.
- `/vote` still uses `src/data/movies.json` (last season's films), which the
  2026 results depend on. It does not read the watchlist yet.

## RSVP (added on this branch)

`/rsvp` is now a One Night page (`OneNightRsvp.tsx`, `OneNightRsvp.css`,
`RsvpForm.tsx` in `src/pages/oneNight/`). It loads the homepage's
`OneNightHome.css` in its own shadow root, so it shares the teal palette,
Helvetica type and topbar/footer; the homepage files are unchanged and its
RSVP buttons already point at `#/rsvp`.

- **Save path:** one Firestore write to the existing `rsvps` collection
  (`src/services/rsvpSubmit.ts`, from `origin/rsvp-2027-draft`). The thank-you
  shows only after Firestore confirms; a retry or reload with the same answers
  reuses one document id. Formspree is gone (old `src/pages/RSVP.tsx` removed).
- **Record shape:** the fields the planner already reads, plus
  `source: 'site'`, `seasonHint: '2027'`, and two head-count answers asked
  only of guests who are coming: `brunch` (Sunday goodbye brunch) and
  `afterParty` (from 10 p.m. near the theater), each 'Yes' | 'Maybe' | 'No'
  ('' for a decline). The planner files 'Yes' brunch as before and shows
  Brunch?/After party chips in Replies. There is no social-hour question.
- **Rules:** `afterParty` is a new field, so the live Firestore rules must list
  it (`firestore.rules` in the repo does) or every RSVP is refused.
- **Event facts:** `src/data/currentSharemony.ts`, shared by Home, About and
  RSVP.
- **Not brought over from the draft:** the stage-2 `firestore.rules`
  (organizer-only reads) and the planner's Google sign-in for Replies. Rules
  and planner are unchanged here, and the form works under the current rules.
  Under those rules `rsvps` is still readable by anyone with the project
  config; tightening that is a separate, approved step (see the draft's
  `docs/rsvp-2027-rollout.md`).
- **Tests:** `npm test` (form on the fake Firestore: accept, tentative,
  decline, slow confirm, failure then retry, resend, double press) and
  `npm run test:rules` (the form's write against `firestore.rules` on the
  emulator, project `demo-seanscars`; needs Java). Try failure paths by hand
  with `npm run dev:fake` and `/?rsvpFail=1#/rsvp` or `/?rsvpDelay=20000#/rsvp`.
