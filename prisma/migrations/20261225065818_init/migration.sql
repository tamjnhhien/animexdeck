-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('ANIMATION', 'COMIC');

-- CreateEnum
CREATE TYPE "MediaFormat" AS ENUM ('ANIME', 'CARTOON', 'DONGHUA', 'MANGA', 'MANHWA', 'WEBTOON', 'COMIC');

-- CreateEnum
CREATE TYPE "MediaStatus" AS ENUM ('IN_PROGRESS', 'PLANNED', 'COMPLETED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('ADDED', 'PROGRESS', 'STATUS', 'RATED');

-- CreateTable
CREATE TABLE "MediaItem" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "originalTitle" TEXT,
    "kind" "MediaKind" NOT NULL,
    "format" "MediaFormat" NOT NULL,
    "status" "MediaStatus" NOT NULL DEFAULT 'PLANNED',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER,
    "rating" INTEGER,
    "creator" TEXT,
    "year" INTEGER,
    "genres" TEXT[],
    "tags" TEXT[],
    "note" TEXT,
    "coverUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectionItem" (
    "collectionId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CollectionItem_pkey" PRIMARY KEY ("collectionId","itemId")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL,
    "value" INTEGER,
    "status" "MediaStatus",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MediaItem_status_updatedAt_idx" ON "MediaItem"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MediaItem_title_format_key" ON "MediaItem"("title", "format");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_name_key" ON "Collection"("name");

-- CreateIndex
CREATE INDEX "CollectionItem_itemId_idx" ON "CollectionItem"("itemId");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_itemId_idx" ON "ActivityLog"("itemId");

-- AddForeignKey
ALTER TABLE "CollectionItem" ADD CONSTRAINT "CollectionItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CollectionItem" ADD CONSTRAINT "CollectionItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "MediaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "MediaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
