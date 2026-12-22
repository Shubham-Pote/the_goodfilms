-- Adds Better Auth tables and migrates existing username/password users into
-- credential accounts. Existing user IDs, roles, avatars, descriptions, and
-- bcrypt hashes are preserved. Legacy browser JWTs are intentionally not
-- migrated; users sign in once after cutover.

-- Guard against username collisions before creating a unique index. Better
-- Auth normalizes usernames to lowercase, so "Alice" and "alice" collide.
DO $$
DECLARE
    duplicate_usernames INTEGER;
BEGIN
    SELECT COUNT(*) INTO duplicate_usernames
    FROM (
        SELECT lower("username")
        FROM "User"
        GROUP BY 1
        HAVING COUNT(*) > 1
    ) duplicates;

    IF duplicate_usernames > 0 THEN
        RAISE EXCEPTION 'Cannot add Better Auth usernames: % username(s) collide after lowercase normalization. Resolve them before migrating.', duplicate_usernames;
    END IF;
END $$;

-- Extend User with Better Auth fields.
ALTER TABLE "User"
    ADD COLUMN "name" TEXT,
    ADD COLUMN "email" TEXT,
    ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "emailIsPlaceholder" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "displayUsername" TEXT,
    ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill legacy users. The placeholder address is never a real inbox and is
-- flagged so the UI and server can treat it as "no email added yet".
UPDATE "User"
SET
    "name" = "username",
    "displayUsername" = "username",
    "email" = 'legacy-' || "id" || '@users.invalid',
    "emailIsPlaceholder" = true
WHERE "email" IS NULL;

-- Usernames are normalized to lowercase so username sign-in keeps working.
UPDATE "User" SET "username" = lower("username");

-- Required by Better Auth; legacy-only fields become nullable so Google-only
-- accounts can be created.
ALTER TABLE "User"
    ALTER COLUMN "name" SET NOT NULL,
    ALTER COLUMN "email" SET NOT NULL,
    ALTER COLUMN "password" DROP NOT NULL,
    ALTER COLUMN "gender" DROP NOT NULL,
    ALTER COLUMN "username" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Account_userId_idx" ON "Account"("userId");
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Move existing bcrypt hashes into credential accounts. The hash is copied
-- unchanged; Better Auth verifies legacy bcrypt hashes and hashes new
-- passwords with its own algorithm.
INSERT INTO "Account" ("id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt")
SELECT
    gen_random_uuid()::text,
    u."id",
    'credential',
    u."id",
    u."password",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User" u
WHERE u."password" IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "Account" a
      WHERE a."userId" = u."id" AND a."providerId" = 'credential'
  );
