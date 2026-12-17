# 2027 RSVP switch-over

Moves the RSVP form from Formspree to a direct Firestore write, and limits reading replies to signed-in organizers. Do the steps in order; each one is safe to stop after.

## 1. Turn on Google sign-in (Firebase console)

1. Authentication, Sign-in method: enable **Google**.
2. Authentication, Settings, Authorized domains: check that the site's domain (the GitHub Pages or custom domain the site is served from) and `localhost` are listed.

Nothing changes for guests or the planner yet.

## 2. Publish stage-1 rules (adds the organizer list, tightens nothing)

Firestore, Rules. Keep the rules that are live now and add this block just above `// ---------- Everything else ----------`, then Publish:

```
    // Organizers: each may check their own entry; nobody writes from the app.
    match /organizers/{uid} {
      allow get: if request.auth != null && request.auth.uid == uid;
      allow list, write: if false;
    }
```

Check that the timer syncs (`/#/timer`) and that a vote submits.

## 3. Merge the branch (deploys the site)

After the merge, guests' RSVPs go straight to `rsvps`. The live rules already allow this write (same fields as before), so the form works right away. The planner's Replies view now asks for a Google sign-in before it shows replies.

To verify step 4 before merging instead, run the branch locally with `npm run dev` (real project) and do step 4 at `http://localhost:5173/#/plan`.

## 4. Confirm organizer access (before tightening anything)

1. Open the planner, Guests, Replies. Press **Sign in with Google** and use the organizer account.
2. It says the account isn't an organizer yet and shows its uid.
3. Firebase console, Firestore: start collection `organizers`, document id = that uid, one field (for example `note` = `Sean`). Repeat for any co-organizer.
4. Reload Replies. The inbox loads. Organizer access works while the old rules are still in place.

Don't go on until this works.

## 5. Publish the final rules (stage 2)

1. Firestore, Rules: paste the whole `firestore.rules` from the repo over the editor contents. Don't publish yet.
2. In the Rules Playground, with the pasted rules:
   - Unauthenticated, `get` `/rsvps/anything`: **denied**.
   - Authenticated, Firebase UID = your organizer uid, `get` `/rsvps/anything`: **allowed**.
   - Authenticated with a made-up uid, `get` `/rsvps/anything`: **denied**.
3. Publish.
4. Reload Replies: the inbox still loads. Check the timer and a vote as usual.

## 6. One live test RSVP (only when you choose to)

Submit one RSVP on the live site with a test name, then check it appears once in Replies (2027) and press Ignore (or delete it in the console). Afterwards you can turn off the old Formspree form in Formspree's dashboard.

## Undo

- Rules: Firestore, Rules keeps a history; re-publish the previous version.
- Site: revert the merge commit on `main` (that redeploys). Replies written meanwhile stay in `rsvps`.
