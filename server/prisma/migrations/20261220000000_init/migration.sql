-- CreateEnum
CREATE TYPE "WatchStatus" AS ENUM ('WATCHING', 'COMPLETED', 'ON_HOLD', 'DROPPED', 'PLAN_TO_WATCH');
CREATE TYPE "Theme" AS ENUM ('DARK', 'LIGHT');
CREATE TYPE "RelationshipType" AS ENUM ('MAIN', 'SEQUEL', 'PREQUEL', 'MOVIE', 'SPIN_OFF', 'OVA_SPECIAL', 'ALTERNATIVE');
CREATE TYPE "TokenPurpose" AS ENUM ('EMAIL_VERIFY', 'PASSWORD_RESET');

-- CreateTable
CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "avatar" TEXT,
  "biography" TEXT,
  "emailVerifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Session" (
  "id" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "csrfToken" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userAgent" TEXT,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuthToken" (
  "id" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "purpose" "TokenPurpose" NOT NULL,
  "userId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuthToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Anime" (
  "id" SERIAL NOT NULL,
  "malId" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "synopsis" TEXT,
  "imageUrl" TEXT,
  "releaseYear" INTEGER,
  "episodeCount" INTEGER,
  "type" TEXT,
  "status" TEXT,
  "externalMetadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Anime_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserAnimeList" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "animeId" INTEGER NOT NULL,
  "watchingStatus" "WatchStatus" NOT NULL DEFAULT 'PLAN_TO_WATCH',
  "watchedEpisodes" INTEGER NOT NULL DEFAULT 0,
  "personalRating" INTEGER,
  "startDate" TIMESTAMP(3),
  "completionDate" TIMESTAMP(3),
  "notes" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserAnimeList_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "UserAnimeList_rating_range" CHECK ("personalRating" IS NULL OR ("personalRating" BETWEEN 1 AND 10)),
  CONSTRAINT "UserAnimeList_episodes_nonneg" CHECK ("watchedEpisodes" >= 0)
);

CREATE TABLE "Review" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "animeId" INTEGER NOT NULL,
  "rating" INTEGER NOT NULL,
  "reviewText" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Review_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Review_rating_range" CHECK ("rating" BETWEEN 1 AND 10)
);

CREATE TABLE "Favourite" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "animeId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Favourite_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AnimeFranchise" (
  "id" SERIAL NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "imageUrl" TEXT,
  CONSTRAINT "AnimeFranchise_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FranchiseRelationship" (
  "id" SERIAL NOT NULL,
  "franchiseId" INTEGER NOT NULL,
  "sourceMalId" INTEGER NOT NULL,
  "targetMalId" INTEGER NOT NULL,
  "relationshipType" "RelationshipType" NOT NULL,
  "explanation" TEXT,
  CONSTRAINT "FranchiseRelationship_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FranchiseEntry" (
  "id" SERIAL NOT NULL,
  "franchiseId" INTEGER NOT NULL,
  "malId" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "entryType" "RelationshipType" NOT NULL,
  "releaseOrder" INTEGER NOT NULL,
  "chronoOrder" INTEGER NOT NULL,
  "recommendedOrder" INTEGER NOT NULL,
  "note" TEXT,
  CONSTRAINT "FranchiseEntry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserPreferences" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "theme" "Theme" NOT NULL DEFAULT 'DARK',
  "preferredGenres" TEXT[],
  "otherPreferences" JSONB,
  CONSTRAINT "UserPreferences_pkey" PRIMARY KEY ("id")
);

-- Indexes and unique constraints
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE UNIQUE INDEX "AuthToken_tokenHash_key" ON "AuthToken"("tokenHash");
CREATE INDEX "AuthToken_userId_purpose_idx" ON "AuthToken"("userId", "purpose");
CREATE UNIQUE INDEX "Anime_malId_key" ON "Anime"("malId");
CREATE UNIQUE INDEX "UserAnimeList_userId_animeId_key" ON "UserAnimeList"("userId", "animeId");
CREATE INDEX "UserAnimeList_userId_watchingStatus_idx" ON "UserAnimeList"("userId", "watchingStatus");
CREATE UNIQUE INDEX "Review_userId_animeId_key" ON "Review"("userId", "animeId");
CREATE INDEX "Review_animeId_createdAt_idx" ON "Review"("animeId", "createdAt");
CREATE UNIQUE INDEX "Favourite_userId_animeId_key" ON "Favourite"("userId", "animeId");
CREATE UNIQUE INDEX "AnimeFranchise_slug_key" ON "AnimeFranchise"("slug");
CREATE INDEX "FranchiseRelationship_franchiseId_idx" ON "FranchiseRelationship"("franchiseId");
CREATE UNIQUE INDEX "FranchiseEntry_franchiseId_malId_key" ON "FranchiseEntry"("franchiseId", "malId");
CREATE UNIQUE INDEX "UserPreferences_userId_key" ON "UserPreferences"("userId");

-- Foreign keys
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuthToken" ADD CONSTRAINT "AuthToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserAnimeList" ADD CONSTRAINT "UserAnimeList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserAnimeList" ADD CONSTRAINT "UserAnimeList_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FranchiseRelationship" ADD CONSTRAINT "FranchiseRelationship_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "AnimeFranchise"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPreferences" ADD CONSTRAINT "UserPreferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
