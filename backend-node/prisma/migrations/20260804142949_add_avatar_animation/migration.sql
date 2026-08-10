-- AlterTable
ALTER TABLE "Child" ADD COLUMN     "selectedAvatarId" TEXT;

-- CreateTable
CREATE TABLE "MediaItem" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "modality" TEXT NOT NULL,
    "mediaUrl" TEXT,
    "sensoryTags" JSONB NOT NULL,
    "isPersonalized" BOOLEAN NOT NULL DEFAULT false,
    "assignedChildId" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaFeedback" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "successCount" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "failureCount" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaregiverAlert" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "alertType" TEXT NOT NULL,
    "anxietyScore" DOUBLE PRECISION NOT NULL,
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CaregiverAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Avatar" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "modelUrl" TEXT NOT NULL,
    "rigType" TEXT NOT NULL DEFAULT 'mixamo',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Avatar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Animation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "emotion" TEXT NOT NULL,
    "glbUrl" TEXT NOT NULL,
    "rigType" TEXT NOT NULL DEFAULT 'mixamo',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Animation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Animation_name_key" ON "Animation"("name");

-- AddForeignKey
ALTER TABLE "Child" ADD CONSTRAINT "Child_selectedAvatarId_fkey" FOREIGN KEY ("selectedAvatarId") REFERENCES "Avatar"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaFeedback" ADD CONSTRAINT "MediaFeedback_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaFeedback" ADD CONSTRAINT "MediaFeedback_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaregiverAlert" ADD CONSTRAINT "CaregiverAlert_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;
