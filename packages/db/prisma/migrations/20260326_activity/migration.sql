-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('POST_LIKED', 'POST_COMMENTED', 'USER_FOLLOWED');

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL,
    "recipientUserId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "postId" TEXT,
    "commentId" TEXT,
    "followTargetUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Activity_dedupeKey_key" ON "Activity"("dedupeKey");

-- CreateIndex
CREATE INDEX "Activity_recipientUserId_createdAt_idx" ON "Activity"("recipientUserId", "createdAt");

-- CreateIndex
CREATE INDEX "Activity_recipientUserId_readAt_idx" ON "Activity"("recipientUserId", "readAt");

-- CreateIndex
CREATE INDEX "Activity_type_createdAt_idx" ON "Activity"("type", "createdAt");

-- CreateIndex
CREATE INDEX "Activity_postId_idx" ON "Activity"("postId");

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_recipientUserId_fkey" FOREIGN KEY ("recipientUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_followTargetUserId_fkey" FOREIGN KEY ("followTargetUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

