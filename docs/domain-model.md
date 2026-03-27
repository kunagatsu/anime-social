# Domain model (anime + manga MVP)

This repo started anime-first, but the catalog is now **anime + manga** with a **unified Media foundation**.

## Canonical catalog

`Media` is the canonical content entity:

- `Media.type`: `ANIME | MANGA`
- shared metadata: titles, synopsis, images, status, averageScore, external source identity
- per-type details:
  - `AnimeDetails` (season/seasonYear/episodes)
  - `MangaDetails` (chapters/volumes)

## Social model

- `Post` may attach to a `Media` record (`Post.mediaId` nullable).
- `Comment`, `PostLike`, `Follow`, and `Activity` are unchanged conceptually and work for both anime and manga posts.

## Tracking / list entries

`MediaListEntry` replaces the old anime-only tracking model.

- `MediaListStatus`: `IN_PROGRESS | COMPLETED | DROPPED | PLANNED`
- UI mapping (product wording):
  - Anime: `IN_PROGRESS` = Watching, `PLANNED` = Plan to watch
  - Manga: `IN_PROGRESS` = Reading, `PLANNED` = Plan to read
- `progress` meaning:
  - Anime: episodes watched
  - Manga: chapters read

This keeps the DB model simple while still letting the UI stay anime/manga-native.

## Custom lists

Custom lists now store `CustomListItem.mediaId` so lists can contain either anime or manga.

## Compatibility layers

For stability, the API keeps `anime/*` routes as wrappers around the media layer.

- New canonical endpoints live under `/api/media/*`
- Legacy endpoints `/api/anime/*` remain (anime-only filters)
- New `/api/manga/*` endpoints exist for manga-only filters

Import follows the same pattern:

- Canonical: `/api/import/media/*`
- Wrappers: `/api/import/anime/*` and `/api/import/manga/*`
