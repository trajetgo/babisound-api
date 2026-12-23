-- CreateEnum
CREATE TYPE "SessionSource" AS ENUM ('MOBILE_APP', 'WEB_APP', 'WHATSAPP_MAGIC_LINK');

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "deviceName" TEXT,
ADD COLUMN     "ipAddress" TEXT,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "revokedAt" TIMESTAMP(3),
ADD COLUMN     "source" "SessionSource" NOT NULL DEFAULT 'MOBILE_APP',
ADD COLUMN     "userAgent" TEXT;

-- CreateIndex
CREATE INDEX "sessions_revokedAt_idx" ON "sessions"("revokedAt");
