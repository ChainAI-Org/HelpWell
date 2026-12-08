-- Several roadmaps, each public or internal (repos/roadmap.ts).
--
-- A public roadmap is the one customers see in the widget and help center,
-- vote on and suggest ideas to; at most one is public at a time. Internal
-- roadmaps are for the team only (for example tracking development work) and
-- never leave the dashboard. Every existing item moves onto "Public roadmap",
-- which is what customers saw before.

CREATE TABLE IF NOT EXISTS helpwell.roadmaps (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  visibility text NOT NULL DEFAULT 'internal',
  position   integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT roadmaps_visibility_check CHECK (visibility IN ('public', 'internal'))
);

-- Only one roadmap can be public.
CREATE UNIQUE INDEX IF NOT EXISTS roadmaps_one_public
  ON helpwell.roadmaps (visibility) WHERE visibility = 'public';

INSERT INTO helpwell.roadmaps (id, name, visibility, position)
VALUES ('rmb_public', 'Public roadmap', 'public', 0)
ON CONFLICT (id) DO NOTHING;

-- Items without a roadmap named (older code, imports) land on the original public one.
ALTER TABLE helpwell.roadmap_items
  ADD COLUMN IF NOT EXISTS roadmap_id text NOT NULL DEFAULT 'rmb_public'
  REFERENCES helpwell.roadmaps (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS roadmap_items_roadmap_idx
  ON helpwell.roadmap_items (roadmap_id, status, votes_count DESC);
