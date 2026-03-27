-- CreateTable
CREATE TABLE "CustomAnimeList" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "CustomAnimeList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomAnimeListItem" (
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "listId" TEXT NOT NULL,
    "animeId" TEXT NOT NULL,

    CONSTRAINT "CustomAnimeListItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomAnimeList_userId_name_key" ON "CustomAnimeList"("userId", "name");

-- CreateIndex
CREATE INDEX "CustomAnimeList_userId_updatedAt_idx" ON "CustomAnimeList"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "CustomAnimeList_isPublic_updatedAt_idx" ON "CustomAnimeList"("isPublic", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CustomAnimeListItem_listId_animeId_key" ON "CustomAnimeListItem"("listId", "animeId");

-- CreateIndex
CREATE INDEX "CustomAnimeListItem_listId_position_idx" ON "CustomAnimeListItem"("listId", "position");

-- CreateIndex
CREATE INDEX "CustomAnimeListItem_animeId_idx" ON "CustomAnimeListItem"("animeId");

-- AddForeignKey
ALTER TABLE "CustomAnimeList" ADD CONSTRAINT "CustomAnimeList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomAnimeListItem" ADD CONSTRAINT "CustomAnimeListItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "CustomAnimeList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomAnimeListItem" ADD CONSTRAINT "CustomAnimeListItem_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;
