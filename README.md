# EDH-life

## What this project is

A mobile life counter for Magic: The Gathering, aimed at Commander (EDH) games.

**Problem:** tracking life with dice is a hassle. Dice get knocked over, totals are hard to
read across the table, and players lose track of each other's life.

**Solution:** each player uses their own phone. One player creates a game and shares a short
code, and the others join with it and claim a seat. When anyone changes any player's life, every
phone updates.

### Version 1 scope

- Create a game and get a join code; join with the code and a display name
- 2 to 6 players per game, chosen when creating it
- The creator gets the first seat, and the others claim any free seat, also during the game
- Starting life of 40 (the Commander default)
- Any player in the game can change any player's life
- Commander damage: each player records the damage they take, and sees the total from each opponent
- Recent changes to each life total are shown for a moment
- Players who are out (0 life, or 21 damage from one commander) are faded, but can keep playing
- The creator can pick a random starting player, and start a rematch with the same players
- A history of changes to life and commander damage, cleared by a rematch and when the game ends
- Any player can roll a d6 or a planechase die, shown on their own phone
- Changes sync live to all phones
- A player who loses connection or restarts the app can rejoin the same seat
- Android first; keep the code iOS-compatible
- A web version with the same features, mainly for players with an iPhone

### Not in version 1

Possible later additions: separate totals for partner commanders, poison and other counters, user
accounts, history of finished games, statistics, more than 6 players, other formats, card lookup.

## Status

All 7 steps of version 1 are done. The Android app is built and works on a phone, using the live
Firebase project `edh-life-b9c2b`, where the security rules are deployed. It is shared as an APK and
is not published on Google Play.

Choosing 2 to 6 players, claiming seats and commander damage were added on 2026-12-29. The security
rules for them are deployed, and they are in the APK with build number 4. Older APKs keep working, but
only show 4 seats and no commander damage.

Recent changes, faded players, the random starting player, rematches and the life ring icon were
released on 2026-12-30, in the APK with build number 5. The security rules for them are deployed.

The web version was published on 2026-12-31 at <https://edh-life-b9c2b.web.app>. The dice and the
history were released the same day, on the web and in the APK with build number 6.

1. Foundation: Expo, theme, linting and tests (done)
2. Game logic: types, game codes and player names (done)
3. Database security rules (done)
4. Sync, using the local Firebase Emulator (done)
5. Screens (done)
6. Live Firebase project (done)
7. Android build (done)

## Development

Requires Node.js 22.13+ or 24.3+, and Expo Go on a phone on the same network.
The emulators also require Java 25 or later. They use a local demo project, so no Firebase
account is needed.

To play during development, run `npm run emulators` and `npm start` in separate terminals. Games
disappear when the emulator stops. Stop it before running the emulator tests, which use the same
ports.

| Command | What it does |
| --- | --- |
| `npm install` | Installs dependencies |
| `npm start` | Starts the development server; scan the QR code with the phone |
| `npm run start:live` | Starts the development server, with the app using the live Firebase project |
| `npm run web` | Starts the development server and opens the web version |
| `npm run build:web` | Builds the web version for the live Firebase project into `dist` |
| `npm run emulators` | Starts the local Firebase Emulator for phones on the same network |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code style |
| `npm test` | Runs the app and game logic tests |
| `npm run test:emulator` | Runs the security rules and sync tests in the local Firebase Emulator |

Screens live in `src/app`, where each file is a route. Other code lives in the rest of `src`,
and tests live in `tests`. The limits in `src/game/constants.ts` are repeated in
`database.rules.json`, so change both together.

The live project has the alias `live`. After changing and testing the security rules, deploy them
with `npx firebase deploy --only database --project live`.

The `preview` profile in `eas.json` builds an APK that can be shared directly. Each build counts
towards the monthly free quota: `npx eas-cli build --platform android --profile preview`.

Code that must differ on the web is in files ending in `.web.ts`, next to the file for phones. The web
page and its icons are in `public`. To try the web version on an iPhone during development, open
`http://<the computer's address>:8081` in Safari on the same network. To publish it, run
`npm run build:web` and then `npx firebase deploy --only hosting --project live`.

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| App | React Native with Expo | One codebase for Android and iOS, producing real installable apps |
| Language | TypeScript, strict mode | Catches mistakes early, especially in shared game data |
| Navigation | Expo Router | Expo's own navigation, where each file in `src/app` is a screen |
| UI | React Native Paper (Material Design 3) | Ready-made, accessible components and theming, and it works in Expo Go |
| Sync and storage | Firebase Realtime Database | Live sync and temporary game storage in one, with no server to run |
| Identity | Firebase Anonymous Auth | Gives each phone an ID without a sign-up; the game code is the "login" |
| Firebase library | Firebase JS SDK | Works in Expo Go, so no custom native code is needed |
| Web version | React Native for Web on Firebase Hosting | Runs the same code in a browser, free and in the same Firebase project |
| Builds | EAS Build | Builds in the cloud, including iOS builds without owning a Mac |
| Tests | Jest, plus the Firebase Emulator | Tests game logic and security rules without touching live data |

### Why a database at all

Phones need a shared place to exchange changes, and a rejoining phone needs somewhere to
fetch the current state. The database holds only small, short-lived game sessions.

### Free-tier limits (checked 2026-12-15)

- Firebase Spark plan: 100 simultaneous connections (about 25 games with 4 players at once), 1 GB
  stored, about 10 GB downloaded per month. No payment method needed.
- Firebase Hosting on Spark (checked 2026-12-31): 10 GB stored and 360 MB downloaded per day. The web
  version is about 0.5 MB on the first visit. Above the limit the site is turned off, not billed.
- Cloud Functions are not available on Spark, so the design does not depend on them.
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

## Contributing

Architecture principles, code guidelines and rules for AI agents are in [CLAUDE.md](CLAUDE.md).
