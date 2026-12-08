-- Chat messages may now be up to 10,000 characters (the old default was 2,000).
--
-- Saving any setting writes the whole document, defaults included, so an
-- install that never chose a length has the old default stored. Only that
-- exact value moves; a length someone picked on purpose stays.

UPDATE helpwell.settings
SET data = jsonb_set(data, '{agent,spend,maxMessageLength}', '10000'::jsonb),
    updated_at = now()
WHERE data #>> '{agent,spend,maxMessageLength}' = '2000';
