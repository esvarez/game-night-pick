# Game Night Pick

Rank your board game collection with 1v1 duels. Game data (players, play time, weight, categories) comes from the [BoardGameGeek](https://boardgamegeek.com) XML API, and each user's ranking is built from their duel results using Elo ratings.

## Repository layout

This is an npm workspaces monorepo:

| Path        | Package                     | Purpose                                                       |
| ----------- | --------------------------- | ------------------------------------------------------------- |
| `shared/`   | `@game-night-pick/shared`   | Types and constants used by both the frontend and the backend |
| `backend/`  | `@game-night-pick/backend`  | API Gateway + Lambda (TypeScript), deployed with AWS SAM      |
| `frontend/` | `@game-night-pick/frontend` | React + Vite + Tailwind single-page app                       |
| `mobile/`   | `@game-night-pick/mobile`   | Expo (React Native) app for iOS and Android                   |

## Requirements

- Node.js 22 or later (see `.nvmrc`)
- npm 10 or later

## Getting started

```sh
npm install
npm run check
```

## Scripts

Run from the repository root:

| Script                 | What it does                                |
| ---------------------- | ------------------------------------------- |
| `npm run mobile`       | Start the Expo dev server for the app       |
| `npm run lint`         | Lint every package with ESLint              |
| `npm run lint:fix`     | Lint and apply automatic fixes              |
| `npm run format`       | Format every file with Prettier             |
| `npm run format:check` | Check formatting without writing            |
| `npm run typecheck`    | Type-check every workspace                  |
| `npm test`             | Run unit tests in every workspace           |
| `npm run check`        | Lint, check formatting, type-check and test |

## Backend

The backend is an AWS SAM application in `backend/`: an HTTP API (API Gateway) in front of TypeScript Lambda functions, plus a DynamoDB table from the earlier multi-user design. The app now keeps its data on the phone ([docs/data-model.md](docs/data-model.md)), and #61 trims the backend to a BGG proxy.

### Prerequisites

- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- AWS credentials for the account you deploy to (`aws configure`, or SSO)
- Docker, only for `sam local`

### Build and deploy

Run SAM through the npm scripts. They put `esbuild` from `node_modules` on the `PATH`, which SAM needs to bundle the functions.

```sh
npm run build -w @game-night-pick/backend      # sam build
cd backend && sam deploy --guided         # first deploy; saves answers to samconfig.toml
cd backend && sam deploy                  # later deploys
```

`sam deploy` prints the `ApiUrl` and `TableName` outputs. Check the deployment with `curl "$ApiUrl/health"`; it returns `{"status":"ok"}`.

Template parameters (`parameter_overrides` in `backend/samconfig.toml`, or `--parameter-overrides`):

| Parameter               | Default                     | Purpose                                                       |
| ----------------------- | --------------------------- | ------------------------------------------------------------- |
| `Stage`                 | `dev`                       | Deployment stage                                              |
| `FrontendOrigin`        | `http://localhost:5173`     | The only origin allowed by CORS; set to the CloudFront domain |
| `BggTokenParameterName` | `/tinder-bgg/dev/bgg-token` | SSM SecureString parameter holding the BGG token (#10)        |

The DynamoDB table has `DeletionPolicy: Retain`, so deleting the stack does not delete user data.

### Run locally

```sh
npm run local -w @game-night-pick/backend      # sam build && sam local start-api
curl http://127.0.0.1:3000/health
```

`sam local` runs the functions in Docker, but they talk to the real AWS account. Functions that use DynamoDB need the deployed table's name, so deploy a dev stack first and pass `TABLE_NAME` with `sam local start-api --env-vars env.json`.

### Adding a function

1. Add a handler in `backend/src/handlers/`, with a unit test next to it.
2. Add an `AWS::Serverless::Function` to `backend/template.yaml`, copying `HealthFunction` and changing `EntryPoints`, `Handler` and the event.
3. Give it only the access it needs, for example `DynamoDBReadPolicy` or `DynamoDBCrudPolicy` on `!Ref Table`. Do not use broad policies.

Functions set `CodeUri: src/` so that SAM skips `npm install` and esbuild bundles everything, including `@game-night-pick/shared`, straight from the workspace.

## Frontend

The frontend in `frontend/` is a React 19 single-page app built with Vite, TypeScript and Tailwind CSS 4. It uses React Router for navigation and TanStack Query for fetching and caching API data.

```sh
cp frontend/.env.example frontend/.env.local   # then edit it
npm run dev                                    # http://localhost:5173
npm run build -w @game-night-pick/frontend          # production build in frontend/dist
```

Configuration comes from `VITE_*` variables (Vite exposes nothing else to the browser). Put them in `frontend/.env.local`, which is git-ignored:

| Variable                    | Purpose                                                             |
| --------------------------- | ------------------------------------------------------------------- |
| `VITE_API_URL`              | Base URL of the API: the `ApiUrl` output of the SAM stack           |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool id, from the stack outputs (#38); used by sign-in |
| `VITE_COGNITO_CLIENT_ID`    | Cognito app client id (#38)                                         |
| `VITE_COGNITO_DOMAIN`       | Cognito hosted UI domain (#38)                                      |

Layout:

- `src/App.tsx` defines the routes: `/` (Collection), `/add`, `/duel`, `/ranking`, `/stats`, and `/login` without the navigation. The pages are placeholders; each one names the issue that builds it.
- `src/lib/api.ts` wraps the shared API client from `@game-night-pick/shared` and adds the web shell's own endpoints. It reads `VITE_API_URL` and sends `Authorization: Bearer <token>` once sign-in (#37) calls `setTokenProvider`. Failed requests throw an `ApiError` carrying the HTTP status. Add one method per endpoint as its feature is built, using the types from `@game-night-pick/shared`.
- `src/lib/queryClient.ts` configures TanStack Query with the shared retry rule: it doesn't retry 4xx errors, which would only repeat the same failure.
- Tests use Vitest, jsdom and Testing Library (`npm test -w @game-night-pick/frontend`).

## Mobile app

The app in `mobile/` is an [Expo](https://docs.expo.dev) (React Native) app on Expo SDK 58, written in TypeScript. It stores everything on the phone; the server is only needed to look games up on BGG.

```sh
npm install        # at the root; sets up every workspace, mobile included
npm run mobile     # starts the Expo dev server and prints a QR code
```

- App id `dev.ericksuarez.gamenightpick` (iOS bundle id and Android package) and URL scheme `gamenightpick`, set in `mobile/app.json`. The app id can't change after the first store upload.
- `ios/` and `android/` are generated from `app.json` when a native build runs (Continuous Native Generation), so they are git-ignored. Configure native behavior in `app.json` and config plugins, never in those folders.
- Add packages with `npx expo install <package>` from `mobile/`, so they get the version that matches the Expo SDK.
- Metro resolves `@game-night-pick/shared` from the workspace like any other package; Expo configures Metro for npm workspaces automatically.

Layout:

- `src/app/` holds the screens, one file per route ([Expo Router](https://docs.expo.dev/router/introduction/)). `(tabs)/` has the four tabs: Collection, Duel, Ranking and Stats. `add-game.tsx` opens as a modal from the + button on Collection, and `game/[id].tsx` is the game detail. Each screen is a placeholder that names the issue that builds it.
- `src/components/` holds shared components; keep non-route code out of `src/app/`.
- Styling uses [NativeWind](https://www.nativewind.dev) 4, so components take Tailwind classes in `className`, including `dark:` variants, which follow the phone's light or dark setting. NativeWind 4 runs on Tailwind CSS 3 (`mobile/tailwind.config.js`), while the web app uses Tailwind 4; NativeWind's Tailwind 4 version (v5) is still a release candidate.
- Tests use Jest with the `jest-expo` preset and React Native Testing Library (`npm test -w @game-night-pick/mobile`). Import `describe`, `it` and `expect` from `@jest/globals`. Keep test files out of `src/app/`, because every file there becomes a route.
- `npm run bundle -w @game-night-pick/mobile` bundles the app for both platforms into `mobile/dist/` (git-ignored), the quickest way to check that every import resolves.
- `src/db/` holds the on-device SQLite database: the Drizzle schema, the repository functions screens call, and `DatabaseGate`, which runs migrations on start. The tables and the reasons behind them are in [docs/data-model.md](docs/data-model.md). After changing the schema, run `npm run db:generate -w @game-night-pick/mobile` and commit the new migration in `mobile/drizzle/`.
- `src/lib/api.ts` is the client for the BGG proxy, the only server the app calls, with TanStack Query set up in the root layout. Set its URL in `mobile/.env.local` (copy `mobile/.env.example`) as `EXPO_PUBLIC_API_URL`, the `ApiUrl` output of the SAM stack. Expo inlines `EXPO_PUBLIC_*` variables into the bundle, so never put a secret there. The Stats tab shows whether the server answers `GET /health` until the real stats screen (#35) replaces it.
- Import app code with the `@/` alias for `mobile/src/`, for example `import { PagePlaceholder } from '@/components/PagePlaceholder'`.

React is pinned to `19.3.0` in both `mobile/` and `frontend/`, the version Expo SDK 58 and React Native 0.88 require. React Native only runs with that exact version, and two copies of React in one monorepo break the app, so bump both together when Expo moves to a new React.

### Running the app on a phone

There are two ways. Both need the phone and the computer on the same network, since the phone loads the JavaScript from the dev server.

**Expo Go (no build, no accounts):** install Expo Go from the App Store or Google Play, run `npm run mobile`, press `s` to switch the dev server to Expo Go if it says "development build", and scan the QR code. Every native module the app uses so far is included in Expo Go, so this is the quickest way to try a change.

**Development build (your own app on the phone):** a build of Game Night Pick with `expo-dev-client`, made in the cloud by [EAS Build](https://docs.expo.dev/develop/development-builds/introduction/). It's what you'll need once the app uses a native module Expo Go doesn't have, and it runs closer to the store build. The profiles are in `mobile/eas.json`:

| Profile                 | Builds                                                      |
| ----------------------- | ----------------------------------------------------------- |
| `development`           | An Android APK, or an iPhone build installed through a link |
| `development-simulator` | An iOS Simulator build, for a Mac with Xcode                |

One-time setup, from `mobile/`:

```sh
npx eas-cli@latest login      # an Expo account (free)
npx eas-cli@latest init       # links the app to an EAS project; commit the projectId it adds to app.json
```

Then build and install:

```sh
npx eas-cli@latest build --profile development --platform android            # open the link on the phone to install the APK
npx eas-cli@latest build --profile development-simulator --platform ios      # iOS Simulator on a Mac
npx eas-cli@latest device:create && npx eas-cli@latest build --profile development --platform ios   # a real iPhone
```

A real iPhone needs a paid Apple Developer Program membership and the phone registered with `device:create`; until then, use the simulator or Expo Go. Android needs no developer account for an APK.

Rebuild only when native code changes (a new native module or a change to `app.json` plugins). For everything else, run `npm run mobile`, open the dev build and pick the dev server; code changes reload on the phone.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

- **Lint, format, typecheck and test:** `npm ci`, then the same scripts as `npm run check`, then a production build of the frontend and a JavaScript bundle of the mobile app for Android and iOS. Workspaces opt into tests by adding a `test` script. The step also runs `expo-doctor` on the app; it reports problems without failing the build, since some of its checks call Expo's servers.
- **Validate SAM template:** runs `sam validate --lint` and `sam build` on `backend/template.yaml`.

## Shared types

Import shared types from `@game-night-pick/shared` in any workspace:

```ts
import { DEFAULT_ELO } from '@game-night-pick/shared';
import type { Game } from '@game-night-pick/shared';
```

The main types:

- `CatalogGame`: data pulled from BGG for a game.
- `UserGame`: your personal data for a game (`elo`, `duelCount`, `notes`, optional `stars`).
- `Game`: `CatalogGame & UserGame`, one game in the collection. The app stores it as one row in SQLite.
- `Duel`: a 1v1 result with the ratings before and after, so the last duel can be undone.
- `UserProfile`: from the earlier multi-user design; the app keeps settings such as the BGG username in its `settings` table instead.

It also holds the typed API client, `createApiClient`, built on `fetch` alone so the app, the web shell and Node can all use it. Failed requests throw an `ApiError` with the HTTP status, and `shouldRetryRequest` is the TanStack Query retry rule both apps use. Its tests run with Vitest (`npm test -w @game-night-pick/shared`).

The package exports its TypeScript source directly (`"exports": "./src/index.ts"`), so there is no build step; Vite, Metro and esbuild compile it as part of the consuming app.

To add a dependency on it from a new workspace, add `"@game-night-pick/shared": "*"` to that workspace's `dependencies` and run `npm install`.
