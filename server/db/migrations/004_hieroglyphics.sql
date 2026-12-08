CREATE TABLE symbol_dictionary (
  id              SERIAL PRIMARY KEY,
  gardiner_code   TEXT NOT NULL UNIQUE,
  unicode_char    TEXT,
  sign_type       TEXT NOT NULL CHECK (sign_type IN
                  ('uniliteral','biliteral','triliteral','logogram','determinative','other')),
  transliteration TEXT,               -- scholarly transliteration of the sign
  meaning_en      TEXT,
  meaning_ar      TEXT,
  description_en  TEXT,               -- what the sign depicts
  description_ar  TEXT,
  reference       TEXT,
  review_status   TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','verified','rejected')),
  reviewed_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX symbol_dictionary_type_idx ON symbol_dictionary (sign_type);

CREATE TABLE hieroglyphic_scans (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID REFERENCES users(id) ON DELETE CASCADE,
  original_image_path  TEXT NOT NULL,
  processed_image_path TEXT,
  region_bbox          JSONB,
  status               TEXT NOT NULL DEFAULT 'queued'
                       CHECK (status IN ('queued','processing','completed','needs_review','failed')),
  quality_warning      TEXT,
  error_message        TEXT,
  is_saved             BOOLEAN NOT NULL DEFAULT FALSE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX hieroglyphic_scans_user_idx   ON hieroglyphic_scans (user_id, created_at DESC);
CREATE INDEX hieroglyphic_scans_status_idx ON hieroglyphic_scans (status);

CREATE TABLE detected_symbols (
  id            BIGSERIAL PRIMARY KEY,
  scan_id       UUID NOT NULL REFERENCES hieroglyphic_scans(id) ON DELETE CASCADE,
  symbol_id     INT REFERENCES symbol_dictionary(id) ON DELETE SET NULL,
  reading_order INT NOT NULL,
  bbox          JSONB,
  confidence    NUMERIC(4,3) CHECK (confidence BETWEEN 0 AND 1),
  is_uncertain  BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (scan_id, reading_order)
);
CREATE INDEX detected_symbols_symbol_idx ON detected_symbols (symbol_id);

CREATE TABLE translations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id               UUID NOT NULL UNIQUE REFERENCES hieroglyphic_scans(id) ON DELETE CASCADE,
  reading_direction     TEXT CHECK (reading_direction IN ('ltr','rtl','vertical','unknown')),
  transliteration       TEXT,
  translation_en        TEXT,
  translation_ar        TEXT,
  context_en            TEXT,
  context_ar            TEXT,
  overall_confidence    NUMERIC(4,3) CHECK (overall_confidence BETWEEN 0 AND 1),
  provider              TEXT NOT NULL,                 -- which recognition provider produced it
  is_prototype          BOOLEAN NOT NULL DEFAULT TRUE, -- UI must label prototype output
  status                TEXT NOT NULL DEFAULT 'pending_review'
                        CHECK (status IN ('auto_accepted','pending_review','approved','rejected')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX translations_status_idx ON translations (status);

CREATE TABLE translation_sources (
  id             SERIAL PRIMARY KEY,
  translation_id UUID NOT NULL REFERENCES translations(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  author         TEXT,
  url            TEXT,
  citation       TEXT
);
CREATE INDEX translation_sources_tr_idx ON translation_sources (translation_id);

CREATE TABLE translation_reviews (
  id             SERIAL PRIMARY KEY,
  translation_id UUID NOT NULL REFERENCES translations(id) ON DELETE CASCADE,
  reviewer_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  decision       TEXT NOT NULL CHECK (decision IN ('approved','rejected','corrected')),
  notes          TEXT,
  corrected_en   TEXT,
  corrected_ar   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX translation_reviews_tr_idx ON translation_reviews (translation_id, created_at DESC);
