-- The team's own order for issues, set by dragging them in the dashboard's
-- list: a position among the top-level issues, or among one issue's
-- sub-issues. Issues never placed have none and come after the ones that were.
ALTER TABLE helpwell.issues ADD COLUMN IF NOT EXISTS sort_position integer;
