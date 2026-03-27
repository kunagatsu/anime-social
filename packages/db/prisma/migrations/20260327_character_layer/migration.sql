-- Character layer + fandom hub foundations:
-- - Characters belong to Media
-- - Posts require mediaId (media-first rule)
-- - Posts may optionally attach to a Character (must be within the media; enforced in API)
-- - Lightweight PostCategory enum for content sections/filters

-- 1) PostCategory enum.
DO $$ BEGIN
  CREATE TYPE "PostCategory" AS ENUM ('DISCUSSION', 'FANART', 'COSPLAY', 'MEME', 'EDIT', 'GENERAL');
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

-- 2) Character table (belongs to Media).
CREATE TABLE IF NOT EXISTS "Character" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "nameNative" TEXT,
  "description" TEXT,
  "imageUrl" TEXT,
  "sortOrder" INTEGER,
  "externalSource" "ExternalSource",
  "externalId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "mediaId" TEXT NOT NULL,

  CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "Character"
    ADD CONSTRAINT "Character_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN
  -- ignore
END $$;

-- Uniqueness + indexes (dedupe within a media).
CREATE UNIQUE INDEX IF NOT EXISTS "Character_mediaId_slug_key" ON "Character"("mediaId", "slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Character_externalSource_externalId_key" ON "Character"("externalSource", "externalId");
CREATE INDEX IF NOT EXISTS "Character_mediaId_sortOrder_idx" ON "Character"("mediaId", "sortOrder");
CREATE INDEX IF NOT EXISTS "Character_mediaId_name_idx" ON "Character"("mediaId", "name");

-- 3) Posts: category + optional characterId; and enforce mediaId required.
ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "category" "PostCategory" NOT NULL DEFAULT 'GENERAL';
ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "characterId" TEXT;

-- Backfill any legacy posts missing mediaId to the earliest media.
UPDATE "Post"
SET "mediaId" = (SELECT "id" FROM "Media" ORDER BY "createdAt" ASC LIMIT 1)
WHERE "mediaId" IS NULL;

-- If there is still no mediaId (e.g. empty catalog), drop the orphaned posts to satisfy NOT NULL.
DELETE FROM "Post" WHERE "mediaId" IS NULL;

-- Recreate FK to Media with RESTRICT (media-first posts should not be auto-nullified).
ALTER TABLE "Post" DROP CONSTRAINT IF EXISTS "Post_mediaId_fkey";
ALTER TABLE "Post"
  ADD CONSTRAINT "Post_mediaId_fkey"
  FOREIGN KEY ("mediaId") REFERENCES "Media"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- Add FK to Character (optional, set null on delete).
ALTER TABLE "Post" DROP CONSTRAINT IF EXISTS "Post_characterId_fkey";
ALTER TABLE "Post"
  ADD CONSTRAINT "Post_characterId_fkey"
  FOREIGN KEY ("characterId") REFERENCES "Character"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Now enforce required mediaId.
ALTER TABLE "Post" ALTER COLUMN "mediaId" SET NOT NULL;

-- Helpful indexes for hub filtering.
CREATE INDEX IF NOT EXISTS "Post_mediaId_category_createdAt_idx" ON "Post"("mediaId", "category", "createdAt");
CREATE INDEX IF NOT EXISTS "Post_characterId_createdAt_idx" ON "Post"("characterId", "createdAt");
