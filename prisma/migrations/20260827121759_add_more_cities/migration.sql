-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "City" ADD VALUE 'MANCHESTER';
ALTER TYPE "City" ADD VALUE 'LEEDS';
ALTER TYPE "City" ADD VALUE 'BRISTOL';
ALTER TYPE "City" ADD VALUE 'EDINBURGH';
ALTER TYPE "City" ADD VALUE 'OTHER';
