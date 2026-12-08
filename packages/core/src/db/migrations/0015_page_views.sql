-- Where a visitor is, and where they have been.
--
-- The widget records each page a visitor opens (a single-page app's route
-- changes count) and, while the tab is in front of them, keeps the newest
-- row's last_seen_at fresh once a minute. That is what lets a teammate see
-- "Now on /pricing" beside a conversation, and the contact's history group
-- their visits by session: a gap of 30 minutes starts a new one.
-- left_at is set when the tab closes or navigates away, as far as the
-- browser says so.

CREATE TABLE IF NOT EXISTS helpwell.page_views (
  id text PRIMARY KEY,
  contact_id text NOT NULL,
  session_id text NOT NULL,
  url text NOT NULL,
  title text,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz
);

CREATE INDEX IF NOT EXISTS page_views_contact_idx
  ON helpwell.page_views (contact_id, viewed_at DESC);
