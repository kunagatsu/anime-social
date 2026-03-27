-- CreateEnum
CREATE TYPE "AnimeExternalSource" AS ENUM ('ANILIST');

-- AlterTable
ALTER TABLE "Anime" ADD COLUMN "externalSource" "AnimeExternalSource",
ADD COLUMN "externalId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Anime_externalSource_externalId_key" ON "Anime"("externalSource", "externalId");
