-- Issues: comments, history, and the board's Working and Completed columns.
--
-- A board column can be the Completed column (checked-off issues and fixes
-- land there; it always counts as closed) or the Working column (Copy for
-- coding agent moves an issue there; it always counts as open). At most one of
-- each, set from the column's menu.
ALTER TABLE helpwell.issue_statuses ADD COLUMN IF NOT EXISTS completion boolean NOT NULL DEFAULT false;
ALTER TABLE helpwell.issue_statuses ADD COLUMN IF NOT EXISTS started boolean NOT NULL DEFAULT false;

-- An install that has never used Issues gets the new default board: To review,
-- Planned, In progress (Working), Testing, Closed (Completed). Ignored is added
-- the first time someone ignores an issue. A board the team has used or changed
-- is left as it is.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM helpwell.issues)
     AND (SELECT count(*) FROM helpwell.issue_statuses) = 6
     AND EXISTS (SELECT 1 FROM helpwell.issue_statuses WHERE id = 'waiting_release' AND name = 'Waiting on release' AND position = 3)
     AND EXISTS (SELECT 1 FROM helpwell.issue_statuses WHERE id = 'fixed' AND name = 'Fixed' AND closed)
     AND EXISTS (SELECT 1 FROM helpwell.issue_statuses WHERE id = 'ignored' AND name = 'Ignored' AND closed)
  THEN
    DELETE FROM helpwell.issue_statuses WHERE id IN ('waiting_release', 'ignored');
    INSERT INTO helpwell.issue_statuses (id, name, color, closed, position, roadmap_stage, github_status)
      VALUES ('testing', 'Testing', 'orange', false, 3, 'in_progress', NULL)
      ON CONFLICT (id) DO NOTHING;
    UPDATE helpwell.issue_statuses SET name = 'Closed' WHERE id = 'fixed';
  END IF;
END $$;

UPDATE helpwell.issue_statuses s SET completion = true
  WHERE s.id = 'fixed' AND s.closed
    AND NOT EXISTS (SELECT 1 FROM helpwell.issue_statuses o WHERE o.completion);
UPDATE helpwell.issue_statuses s SET started = true
  WHERE s.id = 'in_progress' AND NOT s.closed AND NOT s.completion
    AND NOT EXISTS (SELECT 1 FROM helpwell.issue_statuses o WHERE o.started);

-- What the team wrote on an issue. `author` is the name it was written under
-- (open source has no teammate accounts).
CREATE TABLE IF NOT EXISTS helpwell.issue_comments (
  id         text PRIMARY KEY,
  issue_id   text NOT NULL REFERENCES helpwell.issues (id) ON DELETE CASCADE,
  author     text,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at  timestamptz
);
CREATE INDEX IF NOT EXISTS issue_comments_issue_idx ON helpwell.issue_comments (issue_id, created_at);

-- What happened to an issue, for its History: created, moved, assigned,
-- renamed, combined, merged, sent to GitHub. `actor` is who did it when known
-- (a name, `github` or `agent`); `detail` holds the before and after.
CREATE TABLE IF NOT EXISTS helpwell.issue_history (
  id       text PRIMARY KEY,
  issue_id text NOT NULL REFERENCES helpwell.issues (id) ON DELETE CASCADE,
  actor    text,
  action   text NOT NULL,
  detail   jsonb NOT NULL DEFAULT '{}'::jsonb,
  at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS issue_history_issue_idx ON helpwell.issue_history (issue_id, at DESC);
