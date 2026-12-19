# Locking 2027 RSVP replies to organizers

The 2027 RSVP form on `main` writes to `rsvps`. The live rules from `main`
still let anyone with the site's public Firebase settings read every reply,
emails included. This branch adds the organizer sign-in to the planner and the
rules that lock replies to signed-in organizers. The form keeps working under
them (tested: `npm run test:rules`).

## 1. Lock replies now (Firebase console, no code)

Firestore Database > Rules: replace everything with this branch's
`firestore.rules`, then Publish. In the Rules Playground, check that an
unauthenticated `get` on `rsvps/anything` is denied and an unauthenticated
`create` with a valid reply is allowed.

From then on the planner's Replies tab shows nothing until steps 2 to 4 are
done. New replies still save, and they can be read in the console under
`rsvps` in the meantime.

## 2. Turn on Google sign-in

Authentication > Sign-in method > Google > Enable. Under Settings >
Authorized domains, make sure the site's domain is listed.

## 3. Merge this branch

The Replies tab then asks organizers to sign in with Google.

## 4. Add yourself as an organizer

Sign in on Replies. The page shows your user id. In Firestore, create a
document `organizers/{that id}` with any field (for example `note: "me"`).
Reload; the inbox loads. Never put organizer emails or ids in this repo.

## 5. Clean up

Delete the live test RSVP from `rsvps` (or use Ignore in the planner).

Undo: Firestore Rules keeps a history; republish the previous version.
