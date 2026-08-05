-- AddUniqueConstraint
ALTER TABLE "CommuteRoute" ADD CONSTRAINT "CommuteRoute_originTownId_destinationHubId_key" UNIQUE ("originTownId", "destinationHubId");
