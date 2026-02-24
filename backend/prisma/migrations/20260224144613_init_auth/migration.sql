-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('author', 'reader');

-- CreateEnum
CREATE TYPE "public"."ArticleStatus" AS ENUM ('Draft', 'Published');

-- CreateTable
CREATE TABLE "public"."User" (
    "Id" TEXT NOT NULL,
    "Name" TEXT NOT NULL,
    "Email" TEXT NOT NULL,
    "Password" TEXT NOT NULL,
    "Role" "public"."UserRole" NOT NULL,
    "CreatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "public"."Article" (
    "Id" TEXT NOT NULL,
    "Title" TEXT NOT NULL,
    "Content" TEXT NOT NULL,
    "Category" TEXT NOT NULL,
    "Status" "public"."ArticleStatus" NOT NULL DEFAULT 'Draft',
    "AuthorId" TEXT NOT NULL,
    "CreatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "DeletedAt" TIMESTAMP(3),

    CONSTRAINT "Article_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "public"."ReadLog" (
    "Id" TEXT NOT NULL,
    "ArticleId" TEXT NOT NULL,
    "ReaderId" TEXT,
    "ReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReadLog_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "public"."DailyAnalytics" (
    "Id" TEXT NOT NULL,
    "ArticleId" TEXT NOT NULL,
    "ViewCount" INTEGER NOT NULL,
    "Date" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyAnalytics_pkey" PRIMARY KEY ("Id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_Email_key" ON "public"."User"("Email");

-- CreateIndex
CREATE INDEX "Article_Status_DeletedAt_Category_idx" ON "public"."Article"("Status", "DeletedAt", "Category");

-- CreateIndex
CREATE INDEX "Article_AuthorId_DeletedAt_idx" ON "public"."Article"("AuthorId", "DeletedAt");

-- CreateIndex
CREATE INDEX "ReadLog_ArticleId_ReadAt_idx" ON "public"."ReadLog"("ArticleId", "ReadAt");

-- CreateIndex
CREATE INDEX "DailyAnalytics_ArticleId_Date_idx" ON "public"."DailyAnalytics"("ArticleId", "Date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyAnalytics_ArticleId_Date_key" ON "public"."DailyAnalytics"("ArticleId", "Date");

-- AddForeignKey
ALTER TABLE "public"."Article" ADD CONSTRAINT "Article_AuthorId_fkey" FOREIGN KEY ("AuthorId") REFERENCES "public"."User"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ReadLog" ADD CONSTRAINT "ReadLog_ArticleId_fkey" FOREIGN KEY ("ArticleId") REFERENCES "public"."Article"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ReadLog" ADD CONSTRAINT "ReadLog_ReaderId_fkey" FOREIGN KEY ("ReaderId") REFERENCES "public"."User"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DailyAnalytics" ADD CONSTRAINT "DailyAnalytics_ArticleId_fkey" FOREIGN KEY ("ArticleId") REFERENCES "public"."Article"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
