-- CreateEnum
CREATE TYPE "City" AS ENUM ('LONDON', 'BIRMINGHAM');

-- CreateTable
CREATE TABLE "TechHub" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" "City" NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,

    CONSTRAINT "TechHub_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industry" TEXT,
    "isLicensedSponsor" BOOLEAN NOT NULL DEFAULT false,
    "licenseType" TEXT,
    "techHubId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "techStack" TEXT[],
    "isHybrid" BOOLEAN NOT NULL DEFAULT true,
    "officeDaysPerWeek" INTEGER NOT NULL DEFAULT 2,
    "jobUrl" TEXT NOT NULL,
    "postedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommuterTown" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "closestStation" TEXT NOT NULL,

    CONSTRAINT "CommuterTown_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommuteRoute" (
    "id" TEXT NOT NULL,
    "originTownId" TEXT NOT NULL,
    "destinationHubId" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "anytimeReturnCost" DOUBLE PRECISION NOT NULL,
    "flexiSeasonCost" DOUBLE PRECISION,
    "monthlyPassCost" DOUBLE PRECISION,

    CONSTRAINT "CommuteRoute_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_name_key" ON "Company"("name");

-- CreateIndex
CREATE INDEX "Company_name_idx" ON "Company"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Job_jobUrl_key" ON "Job"("jobUrl");

-- CreateIndex
CREATE INDEX "Job_salaryMin_idx" ON "Job"("salaryMin");

-- CreateIndex
CREATE UNIQUE INDEX "CommuterTown_name_key" ON "CommuterTown"("name");

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_techHubId_fkey" FOREIGN KEY ("techHubId") REFERENCES "TechHub"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommuteRoute" ADD CONSTRAINT "CommuteRoute_originTownId_fkey" FOREIGN KEY ("originTownId") REFERENCES "CommuterTown"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommuteRoute" ADD CONSTRAINT "CommuteRoute_destinationHubId_fkey" FOREIGN KEY ("destinationHubId") REFERENCES "TechHub"("id") ON DELETE CASCADE ON UPDATE CASCADE;
