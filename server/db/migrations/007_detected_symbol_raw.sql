-- Signs reported by the recognition provider that are not (yet) in the dictionary
-- keep their raw values here. They are never auto-added to the dictionary.
ALTER TABLE detected_symbols
  ADD COLUMN raw_code            TEXT,
  ADD COLUMN raw_transliteration TEXT,
  ADD COLUMN raw_meaning         TEXT;
