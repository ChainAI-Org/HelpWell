-- Issues: the team's one tracker (repos/issues.ts).
--
-- An issue is a bug, a feature request or a task. Bugs arrive three ways: the
-- widget captures a JavaScript error on the customer's site (errors with the
-- same fingerprint are one issue, counted by occurrence and by person), a
-- teammate turns a conversation into one, or someone adds it by hand. Each
-- issue has a number shown with the install's prefix (`ACME-12`), a status from
-- the install's own list, an assignee from its people (each with a GitHub
-- username), and optionally sits under another issue as a sub-issue, one level
-- deep. When a repository is set, an issue can become a GitHub issue and its
-- state syncs back through the GitHub webhook.

CREATE TABLE IF NOT EXISTS helpwell.issue_statuses (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  color         text NOT NULL DEFAULT 'purple',
  closed        boolean NOT NULL DEFAULT false,
  position      integer NOT NULL DEFAULT 0,
  -- The roadmap stage a linked card moves to, and the GitHub project status it matches.
  roadmap_stage text,
  github_status text,
  CONSTRAINT issue_statuses_stage_check
    CHECK (roadmap_stage IS NULL OR roadmap_stage IN ('under_review', 'planned', 'in_progress', 'shipped'))
);

INSERT INTO helpwell.issue_statuses (id, name, color, closed, position, roadmap_stage, github_status) VALUES
  ('to_review',       'To review',          'red',    false, 0, 'under_review', 'Triage'),
  ('planned',         'Planned',            'purple', false, 1, 'planned',      'Todo'),
  ('in_progress',     'In progress',        'blue',   false, 2, 'in_progress',  'In Progress'),
  ('waiting_release', 'Waiting on release', 'orange', false, 3, 'in_progress',  NULL),
  ('fixed',           'Fixed',              'green',  true,  4, 'shipped',      'Done'),
  ('ignored',         'Ignored',            'gray',   true,  5, NULL,           'Won''t do')
ON CONFLICT (id) DO NOTHING;

-- The people issues are assigned to. Open source has no teammate accounts, so
-- a person is a name and the GitHub username their issues are assigned to.
CREATE TABLE IF NOT EXISTS helpwell.issue_people (
  id           text PRIMARY KEY,
  name         text NOT NULL,
  github_login text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS issue_people_login_idx
  ON helpwell.issue_people (lower(github_login)) WHERE github_login IS NOT NULL;

-- Issue numbers, one counter for the install.
CREATE TABLE IF NOT EXISTS helpwell.issue_counter (
  id   text PRIMARY KEY DEFAULT 'issues',
  next integer NOT NULL DEFAULT 1
);
INSERT INTO helpwell.issue_counter (id, next) VALUES ('issues', 1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS helpwell.issues (
  id              text PRIMARY KEY,
  number          integer NOT NULL,
  kind            text NOT NULL DEFAULT 'bug',
  -- captured: the widget saw it; reported: from a conversation; manual: added by
  -- hand (or Combine); github: came in from the repository.
  origin          text NOT NULL DEFAULT 'manual',
  title           text NOT NULL,
  description     text,
  -- A captured error's message, and its stack, browser and source.
  message         text,
  detail          jsonb NOT NULL DEFAULT '{}'::jsonb,
  path            text,
  status_id       text NOT NULL,
  assignee_id     text REFERENCES helpwell.issue_people (id) ON DELETE SET NULL,
  parent_id       text REFERENCES helpwell.issues (id) ON DELETE SET NULL,
  due_on          date,
  estimate        text,
  repository      text,
  github          jsonb,
  roadmap_item_id text REFERENCES helpwell.roadmap_items (id) ON DELETE SET NULL,
  people          integer NOT NULL DEFAULT 0,
  occurrences     integer NOT NULL DEFAULT 0,
  first_seen      timestamptz NOT NULL DEFAULT now(),
  last_seen       timestamptz NOT NULL DEFAULT now(),
  merged_into     text,
  regressed_at    timestamptz,
  closed_at       timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT issues_kind_check CHECK (kind IN ('bug', 'feature', 'task')),
  CONSTRAINT issues_origin_check CHECK (origin IN ('captured', 'reported', 'manual', 'github'))
);
CREATE UNIQUE INDEX IF NOT EXISTS issues_number_idx ON helpwell.issues (number);
CREATE INDEX IF NOT EXISTS issues_list_idx ON helpwell.issues (last_seen DESC) WHERE merged_into IS NULL;
CREATE INDEX IF NOT EXISTS issues_parent_idx ON helpwell.issues (parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS issues_roadmap_idx ON helpwell.issues (roadmap_item_id) WHERE roadmap_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS issues_github_idx
  ON helpwell.issues (lower(github->>'repository'), ((github->>'number')::int)) WHERE github IS NOT NULL;

-- A captured error's fingerprint: the same problem seen again joins its issue.
CREATE TABLE IF NOT EXISTS helpwell.issue_fingerprints (
  fingerprint text PRIMARY KEY,
  issue_id    text NOT NULL REFERENCES helpwell.issues (id) ON DELETE CASCADE
);

-- Each time the widget saw it (the newest kept per issue), and who it reached.
CREATE TABLE IF NOT EXISTS helpwell.issue_events (
  id         text PRIMARY KEY,
  issue_id   text NOT NULL REFERENCES helpwell.issues (id) ON DELETE CASCADE,
  person     text NOT NULL,
  contact_id text,
  path       text,
  message    text,
  detail     jsonb NOT NULL DEFAULT '{}'::jsonb,
  at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS issue_events_issue_idx ON helpwell.issue_events (issue_id, at DESC);

-- The conversations an issue came from or was added to.
CREATE TABLE IF NOT EXISTS helpwell.issue_links (
  issue_id   text NOT NULL REFERENCES helpwell.issues (id) ON DELETE CASCADE,
  kind       text NOT NULL DEFAULT 'conversation',
  ref_id     text NOT NULL,
  contact_id text,
  at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (issue_id, kind, ref_id),
  CONSTRAINT issue_links_kind_check CHECK (kind IN ('conversation'))
);
CREATE INDEX IF NOT EXISTS issue_links_ref_idx ON helpwell.issue_links (kind, ref_id);

-- Everyone an issue reached, once each (the events above are trimmed; this is not).
CREATE TABLE IF NOT EXISTS helpwell.issue_reach (
  issue_id text NOT NULL REFERENCES helpwell.issues (id) ON DELETE CASCADE,
  person   text NOT NULL,
  PRIMARY KEY (issue_id, person)
);
