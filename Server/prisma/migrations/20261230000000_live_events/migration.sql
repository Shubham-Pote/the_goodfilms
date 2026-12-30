-- Some installations already have the live schema from prisma db push.
DO $$ BEGIN
    CREATE TYPE "EventStatus" AS ENUM ('UPCOMING', 'LIVE', 'ENDED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "StreamType" AS ENUM ('DASH', 'HLS');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "LiveEvent" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "thumbnail" TEXT,
    "status" "EventStatus" NOT NULL DEFAULT 'UPCOMING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS "LiveStream" (
    "id" TEXT PRIMARY KEY,
    "eventId" TEXT NOT NULL REFERENCES "LiveEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "name" TEXT NOT NULL,
    "streamUrl" TEXT NOT NULL,
    "streamType" "StreamType" NOT NULL,
    "drmScheme" TEXT,
    "drmKeyId" TEXT,
    "drmKey" TEXT,
    "licenseUrl" TEXT,
    "referer" TEXT,
    "cookie" TEXT,
    "origin" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "LiveEvent_createdAt_idx" ON "LiveEvent"("createdAt");
CREATE INDEX IF NOT EXISTS "LiveStream_eventId_idx" ON "LiveStream"("eventId");
