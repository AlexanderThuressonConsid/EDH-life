# EDH-life: rules for agents

The project description, scope, status and tech stack are in the README, imported here:

@README.md

Update the README when a decision, command or the project status changes.

## Architecture principles

1. **The database is the source of truth.** Screens show synced state. Never keep a second,
   competing copy of life totals.
2. **Send changes, not totals.** Write life changes as atomic increments (`-1`, `+5`), never
   as "set life to 37". Otherwise two players tapping at once overwrite each other.
3. **Keep layers separate.** Dependencies point one way: UI -> game logic -> sync interface.
   - Game logic is plain TypeScript with no React or Firebase imports.
   - Only the sync layer imports Firebase, behind an interface, so it can be replaced.
4. **Taps respond instantly.** Update the screen at once and sync in the background. Show
   clearly when the phone is offline.
5. **Security rules are the real protection.** The app can be tampered with, so the database
   rules must enforce access:
   - Only signed-in (anonymous) users have any access.
   - Games cannot be listed; a user must know the code.
   - Only players seated in a game can change its life totals.
   - Seats are fixed slots, one per life total set at creation, so no extra player can join.
   - Data types and value ranges are validated.
6. **Game codes are hard to guess and easy to read aloud.** Generate them randomly, avoid
   look-alike characters (`0/O`, `1/I`), and check for collisions.
7. **Sessions are temporary.** Every game has a creation time and an expiry. Store only a
   display name and an anonymous ID, with no other personal data.
8. **Design for the table.** Large tap targets, totals readable at a distance, and the screen
   stays awake during a game.
9. **Keep it simple.** Build only what the current version needs. Prefer what Expo already
   provides over a new dependency.
10. **Stay within the free tier.** The design must not depend on Firebase Cloud Functions,
    which need a paid plan.
11. **Test what matters.** Cover game logic, simultaneous changes, rejoining and security
    rules.

## Code and component guidelines

- **Small components with one job.** Split a component when it does several things or becomes
  hard to read.
- **Screens compose, components display.** Screens fetch state through hooks and pass it down.
  Reusable components take props and callbacks, and know nothing about Firebase.
- **Logic lives in hooks or game logic**, not in component markup.
- **Use Paper first.** Build a custom component only when Paper has nothing suitable, such as
  the large life counter panel. Do not add a second UI library.
- **Style through the theme.** Colours, fonts and spacing come from one shared theme, not
  hard-coded values. Support light and dark mode.
- **Function components and typed props only.** Avoid `any`.
- **Clear names over comments.** Comment on why, not what. Remove unused code.
- **Reuse when there is real repetition**, not in advance.

## Actions that need human consent

Stop, explain what you want to do and why, and wait for a clear yes. Approval covers that one
action only, not later ones.

**Cost and accounts**
- Anything that could cost money: upgrading a plan, enabling billing, adding a paid service
- Creating accounts, cloud projects, API keys or other credentials

**Live systems and data**
- Deploying anything to the live Firebase project, including security rules
- Loosening security rules, even temporarily or for testing
- Deleting or bulk-changing live data
- Changing the data structure in a way that breaks installed versions of the app

**Releases**
- Submitting to Google Play or the App Store, or sharing a build with others
- Starting an EAS cloud build (the free quota is limited)
- Changing the app's package name or bundle ID, or creating, replacing or deleting signing keys

**Git**
- Pushing to `main`, merging a pull request, force-pushing or rewriting pushed history
- Deleting branches, or discarding uncommitted work

**Project direction**
- Replacing any part of the tech stack, or adding a dependency that needs native code
- Collecting more user data, or adding analytics, ads or tracking
- Building features outside the version 1 scope in the README

**Never, even if it seems convenient**
- Commit secrets: service account keys, signing keys, passwords or `.env` files. (The Firebase
  web config in the app is not secret; the security rules are what protect the data.)
- Disable or delete tests just to make them pass
