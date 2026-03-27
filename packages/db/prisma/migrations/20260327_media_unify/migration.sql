-- Major arc: unify anime+manga into a single `Media` catalog.
-- Notes:
-- - This migration preserves existing Anime ids by renaming the table and reusing ids as Media ids.
-- - Anime-only fields are moved into `AnimeDetails`.
-- - Tracking/list, onboarding picks, posts, and custom lists are migrated to reference `Media`.

-- 1) Rename shared enums to media-scoped enums (keeps existing values).
DO $$ BEGIN
  ALTER TYPE "AnimeSeason" RENAME TO "MediaSeason";
EXCEPTION WHEN undefined_object THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TYPE "AnimeStatus" RENAME TO "MediaStatus";
EXCEPTION WHEN undefined_object THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TYPE "AnimeExternalSource" RENAME TO "ExternalSource";
EXCEPTION WHEN undefined_object THEN
  -- ignore
END $$;

-- 2) Create new enums.
DO $$ BEGIN
  CREATE TYPE "MediaType" AS ENUM ('ANIME', 'MANGA');
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

DO $$ BEGIN
  CREATE TYPE "MediaListStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'DROPPED', 'PLANNED');
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

-- 3) Rename `Anime` table -> `Media` and add `type`.
DO $$ BEGIN
  ALTER TABLE "Anime" RENAME TO "Media";
EXCEPTION WHEN undefined_table THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TABLE "Media" ADD COLUMN "type" "MediaType" NOT NULL DEFAULT 'ANIME';
EXCEPTION WHEN duplicate_column THEN
  -- ignore
END $$;

-- 4) Create detail tables.
CREATE TABLE IF NOT EXISTS "AnimeDetails" (
  "mediaId" TEXT NOT NULL,
  "season" "MediaSeason",
  "seasonYear" INTEGER,
  "episodes" INTEGER,
  CONSTRAINT "AnimeDetails_pkey" PRIMARY KEY ("mediaId")
);

DO $$ BEGIN
  ALTER TABLE "AnimeDetails"
    ADD CONSTRAINT "AnimeDetails_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

CREATE TABLE IF NOT EXISTS "MangaDetails" (
  "mediaId" TEXT NOT NULL,
  "chapters" INTEGER,
  "volumes" INTEGER,
  CONSTRAINT "MangaDetails_pkey" PRIMARY KEY ("mediaId")
);

DO $$ BEGIN
  ALTER TABLE "MangaDetails"
    ADD CONSTRAINT "MangaDetails_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

-- 5) Move anime-only fields into AnimeDetails, then drop from Media.
INSERT INTO "AnimeDetails" ("mediaId", "season", "seasonYear", "episodes")
SELECT "id", "season", "seasonYear", "episodes"
FROM "Media"
ON CONFLICT ("mediaId") DO NOTHING;

DO $$ BEGIN
  ALTER TABLE "Media" DROP COLUMN "season";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;
DO $$ BEGIN
  ALTER TABLE "Media" DROP COLUMN "seasonYear";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;
DO $$ BEGIN
  ALTER TABLE "Media" DROP COLUMN "episodes";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;

-- 6) Posts: animeId -> mediaId and drop PostSubject (now redundant with Media).
ALTER TABLE "Post" DROP CONSTRAINT IF EXISTS "Post_animeId_fkey";
DO $$ BEGIN
  ALTER TABLE "Post" RENAME COLUMN "animeId" TO "mediaId";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;
DO $$ BEGIN
  ALTER TABLE "Post"
    ADD CONSTRAINT "Post_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

DROP TABLE IF EXISTS "PostSubject";
DROP TYPE IF EXISTS "PostSubjectType";

DROP INDEX IF EXISTS "Post_animeId_createdAt_idx";
CREATE INDEX IF NOT EXISTS "Post_mediaId_createdAt_idx" ON "Post"("mediaId", "createdAt");

-- 7) Onboarding picks: animeId -> mediaId.
ALTER TABLE "UserOnboardingPick" DROP CONSTRAINT IF EXISTS "UserOnboardingPick_pkey";
ALTER TABLE "UserOnboardingPick" DROP CONSTRAINT IF EXISTS "UserOnboardingPick_animeId_fkey";
DO $$ BEGIN
  ALTER TABLE "UserOnboardingPick" RENAME COLUMN "animeId" TO "mediaId";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;
ALTER TABLE "UserOnboardingPick" ADD CONSTRAINT "UserOnboardingPick_pkey" PRIMARY KEY ("userId", "mediaId");
DO $$ BEGIN
  ALTER TABLE "UserOnboardingPick"
    ADD CONSTRAINT "UserOnboardingPick_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

DROP INDEX IF EXISTS "UserOnboardingPick_animeId_idx";
CREATE INDEX IF NOT EXISTS "UserOnboardingPick_mediaId_idx" ON "UserOnboardingPick"("mediaId");

-- 8) Tracking: AnimeListEntry -> MediaListEntry; animeId -> mediaId; status -> MediaListStatus.
DO $$ BEGIN
  ALTER TABLE "AnimeListEntry" RENAME TO "MediaListEntry";
EXCEPTION WHEN undefined_table THEN
  -- ignore
END $$;

ALTER TABLE "MediaListEntry" DROP CONSTRAINT IF EXISTS "AnimeListEntry_animeId_fkey";
ALTER TABLE "MediaListEntry" DROP CONSTRAINT IF EXISTS "MediaListEntry_animeId_fkey";
ALTER TABLE "MediaListEntry" DROP CONSTRAINT IF EXISTS "AnimeListEntry_userId_animeId_key";
ALTER TABLE "MediaListEntry" DROP CONSTRAINT IF EXISTS "MediaListEntry_userId_animeId_key";

DO $$ BEGIN
  ALTER TABLE "MediaListEntry" RENAME COLUMN "animeId" TO "mediaId";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TABLE "MediaListEntry"
    ALTER COLUMN "status" TYPE "MediaListStatus"
    USING (
      CASE ("status"::text)
        WHEN 'WATCHING' THEN 'IN_PROGRESS'
        WHEN 'PLAN_TO_WATCH' THEN 'PLANNED'
        WHEN 'COMPLETED' THEN 'COMPLETED'
        WHEN 'DROPPED' THEN 'DROPPED'
        ELSE 'PLANNED'
      END
    )::"MediaListStatus";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TABLE "MediaListEntry"
    ADD CONSTRAINT "MediaListEntry_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

ALTER TABLE "MediaListEntry" ADD CONSTRAINT "MediaListEntry_userId_mediaId_key" UNIQUE ("userId", "mediaId");

DROP INDEX IF EXISTS "AnimeListEntry_animeId_idx";
DROP INDEX IF EXISTS "MediaListEntry_animeId_idx";
CREATE INDEX IF NOT EXISTS "MediaListEntry_mediaId_idx" ON "MediaListEntry"("mediaId");

DO $$ BEGIN
  DROP TYPE "AnimeListStatus";
EXCEPTION WHEN undefined_object THEN
  -- ignore
END $$;

-- 9) Custom lists: CustomAnimeList -> CustomList, items -> CustomListItem; animeId -> mediaId.
DO $$ BEGIN
  ALTER TABLE "CustomAnimeList" RENAME TO "CustomList";
EXCEPTION WHEN undefined_table THEN
  -- ignore
END $$;
DO $$ BEGIN
  ALTER TABLE "CustomAnimeListItem" RENAME TO "CustomListItem";
EXCEPTION WHEN undefined_table THEN
  -- ignore
END $$;

ALTER TABLE "CustomListItem" DROP CONSTRAINT IF EXISTS "CustomAnimeListItem_animeId_fkey";
ALTER TABLE "CustomListItem" DROP CONSTRAINT IF EXISTS "CustomListItem_animeId_fkey";
ALTER TABLE "CustomListItem" DROP CONSTRAINT IF EXISTS "CustomAnimeListItem_listId_fkey";

DO $$ BEGIN
  ALTER TABLE "CustomListItem" RENAME COLUMN "animeId" TO "mediaId";
EXCEPTION WHEN undefined_column THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TABLE "CustomListItem"
    ADD CONSTRAINT "CustomListItem_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

DO $$ BEGIN
  ALTER TABLE "CustomListItem"
    ADD CONSTRAINT "CustomListItem_listId_fkey"
    FOREIGN KEY ("listId") REFERENCES "CustomList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

ALTER TABLE "CustomListItem" DROP CONSTRAINT IF EXISTS "CustomAnimeListItem_listId_animeId_key";
ALTER TABLE "CustomListItem" DROP CONSTRAINT IF EXISTS "CustomListItem_listId_animeId_key";
ALTER TABLE "CustomListItem" ADD CONSTRAINT "CustomListItem_listId_mediaId_key" UNIQUE ("listId", "mediaId");

DROP INDEX IF EXISTS "CustomAnimeListItem_animeId_idx";
DROP INDEX IF EXISTS "CustomListItem_animeId_idx";
CREATE INDEX IF NOT EXISTS "CustomListItem_mediaId_idx" ON "CustomListItem"("mediaId");

-- 10) Media discovery helpers.
CREATE INDEX IF NOT EXISTS "Media_type_createdAt_idx" ON "Media"("type", "createdAt");

