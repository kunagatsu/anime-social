-- AlterTable
ALTER TABLE "Post" ADD COLUMN "imageUrl" TEXT;

-- CreateIndex
CREATE INDEX "Post_imageUrl_idx" ON "Post"("imageUrl");

