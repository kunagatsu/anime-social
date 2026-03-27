# anime-social

Monorepo for an **anime + manga** social app MVP:

- `apps/web`: Next.js + TypeScript + Tailwind
- `apps/api`: NestJS API (TypeScript)
- `apps/mobile`: Expo + React Native + TypeScript (Expo Router)
- `packages/db`: PostgreSQL schema + ORM (Prisma)
- `packages/config`: shared config (TypeScript)

## Why NestJS for the API?

NestJS keeps the backend in TypeScript (same language/tooling as web/mobile) and provides a scalable, modular structure (modules + DI + guards + pipes) that fits a monorepo MVP.

## Why Expo Router for mobile?

Expo Router gives a mobile-first, scalable navigation foundation with file-based routing and minimal boilerplate.

## Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 15+ (Docker recommended)

## Setup (local)

1. Install deps:

```bash
pnpm install
```

2. Start Postgres (Docker Compose):

```bash
docker compose up -d
```

3. Create env files:

```bash
cp apps/api/.env.example apps/api/.env
cp packages/db/.env.example packages/db/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env
```

PowerShell:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item packages/db/.env.example packages/db/.env
Copy-Item apps/web/.env.example apps/web/.env.local
Copy-Item apps/mobile/.env.example apps/mobile/.env
```

4. Generate Prisma client (no DB required):

```bash
pnpm --filter @anime-social/db prisma:generate
```

5. Apply migrations (requires Postgres running):

```bash
pnpm --filter @anime-social/db db:migrate
```

6. Seed dev/demo data:

```bash
curl -X POST http://localhost:3001/api/dev/seed
```

7. Run dev:

```bash
pnpm dev
```

- Web: `http://localhost:3000`
- API: `http://localhost:3001` (health: `GET /api/health`)
- Mobile (Expo): `pnpm dev:mobile`

## Demo accounts (seeded)

After `POST /api/dev/seed`, you can log in with:

- `akira@local.test` / `akira12345`
- `mika@local.test` / `mika12345`
- `ren@local.test` / `ren12345`
- `sora@local.test` / `sora12345`

## Auth (MVP)

Auth is email + password with bcrypt hashing and a JWT access token.

Endpoints:

- `POST /api/auth/register` (username, email, password, optional displayName)
- `POST /api/auth/login` (email, password) -> `{ accessToken, user }`
- `GET /api/auth/me` (Bearer token) -> `{ user }`

### Session persistence (MVP)

- Web stores `accessToken` + a cached user snapshot in `localStorage` and validates it via `GET /api/auth/me` on load.
- Mobile stores `accessToken` + cached user snapshot in `expo-secure-store` and validates it via `GET /api/auth/me` on app start.
- If validation fails (expired/invalid token), the app logs out automatically.

### What requires login now

Write actions require `Authorization: Bearer <accessToken>`:

- Create post (text): `POST /api/posts`
- Create post (image): `POST /api/posts/media`
- Comment: `POST /api/posts/:id/comments`
- Like/unlike: `POST /api/posts/:id/like`, `DELETE /api/posts/:id/like`
- Follow/unfollow: `POST /api/profile/:id/follow`, `DELETE /api/profile/:id/follow`
- Media list entry create/update/delete (anime + manga tracking)
- Custom list create/update/delete + item create/update/delete
- Activity inbox endpoints

Read endpoints are public (with optional auth shaping in some responses).

### Signed-out UX

- Web: auth-required actions route to `/login?next=<current path>` and return you after login/register (internal paths only).
- Mobile: write actions push `/login`.

## Dev helpers (development-only)

- `POST /api/dev/seed` seeds users/media(posts/comments/likes/follows)/tracking/custom lists (mixed anime + manga)
- `GET /api/dev/status` returns seed/demo status (including demo account emails; no password hashes)

## Onboarding (MVP)

After login/register, if `user.onboardingCompleted === false`, the app routes you to onboarding:

- Web: `/onboarding`
- Mobile: `/onboarding`

During onboarding you can:

- Pick up to 6 favorite titles from the local catalog (anime + manga; seeded + imported)
- Optionally follow a few suggested users

Backend behavior (intentionally lightweight, not a recommendation engine):

- Picks are saved as `UserOnboardingPick` rows and also create missing `MediaListEntry` rows with `status=PLANNED`.
- The feed applies a small signed-in boost for:
  - posts attached to your onboarding picks
  - posts authored by users you follow

Endpoints (auth required):

- `GET /api/onboarding/options`
- `POST /api/onboarding/complete` body: `{ mediaIds: string[], followUserIds?: string[] }` (`animeIds` is accepted for compatibility)

## Activity / inbox (MVP)

This is in-app activity (not push notifications).

Endpoints (auth required):

- `GET /api/activity`
- `GET /api/activity/unread-count`
- `POST /api/activity/read-all`
- `POST /api/activity/:id/read`

What generates activity:

- Someone likes your post -> `POST_LIKED`
- Someone comments on your post -> `POST_COMMENTED`
- Someone follows you -> `USER_FOLLOWED`

Rules:

- No self-activity (you will not get notified about your own likes/comments/follows).
- Likes are de-duped per `recipient + actor + post` and removed on unlike (so the inbox does not fill with stale like items).
- Comments generate one activity per comment.
- Follows are de-duped per `recipient + actor` and removed on unfollow (MVP cleanup behavior).

## Media import (dev tool)

Provider: AniList GraphQL (no API key required, solid title search + core metadata, easy MVP integration).

Endpoints:

- `GET /api/import/media/search?type=&q=` -> external candidates (import-only preview)
- `POST /api/import/media` (auth) body: `{ type, externalId }` -> imports into local `Media`

Wrappers kept for stability:

- `GET /api/import/anime/search?q=` / `POST /api/import/anime`
- `GET /api/import/manga/search?q=` / `POST /api/import/manga`

Imported titles are normalized into Postgres and then available through the normal catalog routes/pages (the frontend never calls AniList directly).

## Characters (fandom hub layer)

Characters are optional, media-scoped attachments that enrich each title page into a fandom hub.

Catalog endpoints (public):

- `GET /api/media/:id/characters`
- `GET /api/characters/:id`
- `GET /api/characters/:id/posts?sort=recent|top&category=`
- `GET /api/characters/search?q=&mediaType=`

Import endpoint (dev/admin; auth required):

- `POST /api/import/media/:id/characters` (imports characters from AniList for an imported title)

## Image posts (MVP)

Storage approach: local/dev file storage (disk) via the API, served from our own backend.

- Uploads are stored at `apps/api/uploads/images` (created automatically on first upload)
- The API serves files from `GET /uploads/*` (so a post `imageUrl` like `/uploads/images/<uuid>.jpg` is safe and controlled)
- Future: swap the storage layer to S3/R2/etc without changing the `Post.imageUrl` shape

Upload endpoint (auth required):

- `POST /api/posts/media` (`multipart/form-data`)
  - field `image`: required (JPEG/PNG/WebP, max 5MB)
  - field `content`: optional text
  - field `mediaId`: required (posts are always anchored to a title)
  - field `category`: optional (`GENERAL` default)
  - field `characterId`: optional (must belong to `mediaId`)
  - (`animeId` is accepted for compatibility with older clients)

Text-only posts (auth required):

- `POST /api/posts` JSON body: `{ content, mediaId, category?, characterId? }`

Rules:

- Every post requires `mediaId`.
- `characterId` is optional; if set, it must belong to the selected media.

## Local catalog (discovery endpoints)

All discovery/browse endpoints return local DB titles (seeded + imported).

Canonical media endpoints:

- `GET /api/media/trending?type=`
- `GET /api/media/popular?type=` -> local heuristic (posts count + list entries + completed count; score fallback)
- `GET /api/media/recently-added?type=` -> newest local titles by `createdAt` (imports appear here immediately)
- `GET /api/media/search?q=&type=` -> local search by slug/title fields
- `GET /api/media/seasons/current` -> anime-only current-season set (dev-friendly; fallback to trending)
- `GET /api/media/:id`
- `GET /api/media/:id/posts`

Wrappers kept for stability:

- `GET /api/anime/*` (anime-only filters)
- `GET /api/manga/*` (manga-only filters)

## Web routes

- `/` home (discovery + feed + composer)
- `/search` local catalog search (anime + manga)
- `/login`
- `/register`
- `/onboarding` first-time taste setup
- `/activity` inbox
- `/profile/[id]` profile
- `/media/[id]` canonical detail page (anime + manga)
- `/characters/[id]` character hub page
- `/anime/[id]` anime wrapper route
- `/manga/[id]` manga wrapper route
- `/post/[id]` post detail (like + comment)
- `/lists/[id]` custom list detail
- `/import/media` media import (dev tool; anime + manga)
- `/import/anime` wrapper
- `/import/manga` wrapper

## Mobile routes (Expo Router)

- `/` home
- `/search`
- `/login`
- `/register`
- `/onboarding`
- `/activity`
- `/profile/[id]`
- `/anime/[id]`
- `/manga/[id]`
- `/characters/[id]`
- `/post/[id]`
- `/lists/[id]`

### Mobile API base URL notes

- Android emulator: `EXPO_PUBLIC_API_URL="http://10.0.2.2:3001"`
- Physical device: use your LAN IP (example: `http://192.168.1.50:3001`)

## Notes / current limitations

- No social login, email verification, password reset, refresh tokens, or roles yet (intentionally MVP).
- No push notifications, realtime sockets, DMs, or image uploads beyond single-image posts yet.
- Postgres migrations will fail if Postgres is not running. Use `docker compose up -d`.
