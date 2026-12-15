# EDH-life

## What this project is

A mobile life counter for Magic: The Gathering, aimed at Commander (EDH) games.

**Problem:** tracking life with dice is a hassle. Dice get knocked over, totals are hard to
read across the table, and players lose track of each other's life.

**Solution:** each player uses their own phone. One player creates a game and shares a short
code, and the others join with it. When anyone changes any player's life, every phone updates.

### Version 1 scope

- Create a game and get a join code; join with the code and a display name
- Up to 4 players per game
- Starting life of 40 (the Commander default)
- Any player in the game can change any player's life
- Changes sync live to all phones
- A player who loses connection or restarts the app can rejoin the same seat
- Android first; keep the code iOS-compatible

### Not in version 1

Do not build these until asked: commander damage, poison and other counters, user accounts,
game history, statistics, more than 4 players, other formats, card lookup.

## Status

Planning. There is no app code yet. Update this file when a decision or command changes.

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| App | React Native with Expo | One codebase for Android and iOS, producing real installable apps |
| Language | TypeScript, strict mode | Catches mistakes early, especially in shared game data |
| UI | React Native Paper (Material Design 3) | Ready-made, accessible components and theming, and it works in Expo Go |
| Sync and storage | Firebase Realtime Database | Live sync and temporary game storage in one, with no server to run |
| Identity | Firebase Anonymous Auth | Gives each phone an ID without a sign-up; the game code is the "login" |
| Firebase library | Firebase JS SDK | Works in Expo Go, so no custom native code is needed |
| Builds | EAS Build | Builds in the cloud, including iOS builds without owning a Mac |
| Tests | Jest, plus the Firebase Emulator | Tests game logic and security rules without touching live data |

### Why a database at all

Phones need a shared place to exchange changes, and a rejoining phone needs somewhere to
fetch the current state. The database holds only small, short-lived game sessions.

### Free-tier limits (checked 2026-12-15)

- Firebase Spark plan: 100 simultaneous connections (about 25 full games at once), 1 GB
  stored, about 10 GB downloaded per month. No payment method needed.
- Cloud Functions are not available on Spark, so **the design must not depend on them**.
- EAS free plan: up to 15 Android and 15 iOS builds. Use Expo Go for daily development.
- Store publishing is not free: Google Play and Apple both charge for developer accounts.
  An Android APK can be shared directly without a store.

### Alternatives considered

- **Supabase:** good, but free projects pause after a week of inactivity, and a relational
  database is more than this needs.
- **Cloudflare Durable Objects:** a strong fit and has a free tier, but we would write and
  maintain our own server. First choice if we outgrow Firebase.
- **Phone to phone (Bluetooth or local Wi-Fi):** no backend, but needs native code, is
  unreliable between Android and iOS, and the game depends on the host's phone.
- **React wrapped with Capacitor:** works, but React Native gives a more native feel.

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
   - Seats are fixed slots, so a fifth player cannot join.
   - Data types and value ranges are validated.
6. **Game codes are hard to guess and easy to read aloud.** Generate them randomly, avoid
   look-alike characters (`0/O`, `1/I`), and check for collisions.
7. **Sessions are temporary.** Every game has a creation time and an expiry. Store only a
   display name and an anonymous ID, with no other personal data.
8. **Design for the table.** Large tap targets, totals readable at a distance, and the screen
   stays awake during a game.
9. **Keep it simple.** Build only what the current version needs. Prefer what Expo already
   provides over a new dependency.
10. **Test what matters.** Cover game logic, simultaneous changes, rejoining and security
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
- Building features outside the current scope

**Never, even if it seems convenient**
- Commit secrets: service account keys, signing keys, passwords or `.env` files. (The Firebase
  web config in the app is not secret; the security rules are what protect the data.)
- Disable or delete tests just to make them pass
