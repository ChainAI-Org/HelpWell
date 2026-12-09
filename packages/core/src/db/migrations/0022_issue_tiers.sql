-- Issues: a caught error is a Bug or a quiet Warning (issues/model.ts, classifyCaptured).
--
-- `tier` is null for issues the team added or that came from a conversation:
-- only caught errors are sorted. `tier_set` is true once the team moved it by
-- hand, and then the counts never move it back.
ALTER TABLE helpwell.issues ADD COLUMN IF NOT EXISTS tier text;
ALTER TABLE helpwell.issues ADD COLUMN IF NOT EXISTS tier_set boolean NOT NULL DEFAULT false;

-- Errors caught before this: several people or a conversation make a bug, one person a warning.
UPDATE helpwell.issues i SET tier = CASE
    WHEN i.people >= 2 OR EXISTS (SELECT 1 FROM helpwell.issue_links l WHERE l.issue_id = i.id)
      THEN 'bug'
    ELSE 'warning'
  END
  WHERE i.origin = 'captured' AND i.tier IS NULL;

CREATE INDEX IF NOT EXISTS issues_tier_idx ON helpwell.issues (tier) WHERE tier IS NOT NULL;

-- History in the order it happened, even when two changes share a moment.
ALTER TABLE helpwell.issue_history ADD COLUMN IF NOT EXISTS seq bigserial;
