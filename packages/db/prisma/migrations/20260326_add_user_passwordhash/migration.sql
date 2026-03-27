-- Add password hash for MVP email+password auth.
-- We default to empty string so existing seed/dev data can migrate cleanly.
-- Seed will update existing users with real password hashes.
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT NOT NULL DEFAULT '';

