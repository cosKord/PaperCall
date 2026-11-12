BEGIN;

DROP TABLE "grant_claims";
ALTER TABLE "markets" DROP COLUMN "grant_pts";

COMMIT;
