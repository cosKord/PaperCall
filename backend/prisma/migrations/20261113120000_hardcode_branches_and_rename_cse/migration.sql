-- Branches are now a fixed product catalogue. Preserve existing CSE-linked
-- records under the new COMP name before pruning the legacy catalogue table.

UPDATE "users"
SET "branch" = 'COMP'
WHERE UPPER(BTRIM("branch")) = 'CSE';

DELETE FROM "branch_exams" AS cse
USING "branch_exams" AS comp
WHERE cse."market_id" = comp."market_id"
  AND UPPER(BTRIM(cse."branch")) = 'CSE'
  AND UPPER(BTRIM(comp."branch")) = 'COMP';

UPDATE "branch_exams"
SET "branch" = 'COMP'
WHERE UPPER(BTRIM("branch")) = 'CSE';

UPDATE "markets" AS market
SET "home_branches" = (
  SELECT jsonb_agg(item."branch" ORDER BY item."first_ordinal") AS "branches"
  FROM (
    SELECT
      CASE
        WHEN UPPER(BTRIM(entry."branch")) = 'CSE' THEN 'COMP'
        ELSE UPPER(BTRIM(entry."branch"))
      END AS "branch",
      MIN(entry."ordinal") AS "first_ordinal"
    FROM jsonb_array_elements_text(market."home_branches")
      WITH ORDINALITY AS entry("branch", "ordinal")
    GROUP BY 1
  ) AS item
)
WHERE EXISTS (
  SELECT 1
  FROM jsonb_array_elements_text(market."home_branches") AS branch("name")
  WHERE UPPER(BTRIM(branch."name")) = 'CSE'
);

DROP TABLE "branches";
