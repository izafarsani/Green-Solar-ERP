-- CreateEnum
CREATE TYPE "FundTxType" AS ENUM ('OPENING_BALANCE', 'TRANSFER');

-- CreateTable
CREATE TABLE "FundTransaction" (
    "id" TEXT NOT NULL,
    "type" "FundTxType" NOT NULL,
    "fromChannel" TEXT,
    "toChannel" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FundTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FundTransaction_createdAt_idx" ON "FundTransaction"("createdAt");
