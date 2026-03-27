-- AlterTable
ALTER TABLE "User"
ADD COLUMN "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "onboardingCompletedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "UserOnboardingPick" (
    "userId" TEXT NOT NULL,
    "animeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserOnboardingPick_pkey" PRIMARY KEY ("userId","animeId")
);

-- CreateIndex
CREATE INDEX "UserOnboardingPick_userId_createdAt_idx" ON "UserOnboardingPick"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UserOnboardingPick_animeId_idx" ON "UserOnboardingPick"("animeId");

-- AddForeignKey
ALTER TABLE "UserOnboardingPick" ADD CONSTRAINT "UserOnboardingPick_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserOnboardingPick" ADD CONSTRAINT "UserOnboardingPick_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

