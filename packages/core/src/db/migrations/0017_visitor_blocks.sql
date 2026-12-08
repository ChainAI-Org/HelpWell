-- Blocked chat visitors (agent/probes.ts).
--
-- A visitor who tries to talk the agent out of its configuration or secrets,
-- or whom the team blocks by hand, is kept out of chat by their contact id
-- and by a keyed hash of their IP address (never the address itself).
-- Automatic blocks expire; a teammate's block stays until it is lifted.

CREATE TABLE IF NOT EXISTS helpwell.visitor_blocks (
  id text PRIMARY KEY,
  contact_id text,
  ip_hash text,
  reason text NOT NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS visitor_blocks_contact_idx ON helpwell.visitor_blocks (contact_id);
CREATE INDEX IF NOT EXISTS visitor_blocks_ip_idx ON helpwell.visitor_blocks (ip_hash);

-- The keyed hash of the address a conversation's latest message came from, so
-- a teammate can block the visitor's IP from the conversation.
ALTER TABLE helpwell.conversations ADD COLUMN IF NOT EXISTS ip_hash text;
