CREATE TABLE categories (
  id         SERIAL PRIMARY KEY,
  type       TEXT NOT NULL CHECK (type IN ('exhibit','faq','facility')),
  slug       TEXT NOT NULL,
  name_en    TEXT NOT NULL,
  name_ar    TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (type, slug)
);

CREATE TABLE museum_locations (
  id                 SERIAL PRIMARY KEY,
  slug               TEXT NOT NULL UNIQUE,
  name_en            TEXT NOT NULL,
  name_ar            TEXT NOT NULL,
  description_en     TEXT,
  description_ar     TEXT,
  location_type      TEXT NOT NULL DEFAULT 'gallery'
                     CHECK (location_type IN ('gallery','facility','entrance','outdoor','other')),
  floor_label        TEXT,
  map_x              NUMERIC(6,2),  -- position on the interactive map (0-100 %)
  map_y              NUMERIC(6,2),
  needs_verification BOOLEAN NOT NULL DEFAULT TRUE,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE exhibits (
  id                       SERIAL PRIMARY KEY,
  slug                     TEXT NOT NULL UNIQUE,
  category_id              INT REFERENCES categories(id) ON DELETE SET NULL,
  location_id              INT REFERENCES museum_locations(id) ON DELETE SET NULL,
  name_en                  TEXT NOT NULL,
  name_ar                  TEXT NOT NULL,
  description_en           TEXT,
  description_ar           TEXT,
  period_en                TEXT,
  period_ar                TEXT,
  significance_en          TEXT,
  significance_ar          TEXT,
  location_verified        BOOLEAN NOT NULL DEFAULT FALSE,
  needs_verification       BOOLEAN NOT NULL DEFAULT TRUE,
  status                   TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  is_featured              BOOLEAN NOT NULL DEFAULT FALSE,
  view_count               INT NOT NULL DEFAULT 0,
  created_by               UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX exhibits_category_idx ON exhibits (category_id);
CREATE INDEX exhibits_status_idx   ON exhibits (status, is_featured);
CREATE INDEX exhibits_name_en_trgm ON exhibits USING gin (name_en gin_trgm_ops);
CREATE INDEX exhibits_name_ar_trgm ON exhibits USING gin (name_ar gin_trgm_ops);

CREATE TABLE exhibit_images (
  id           SERIAL PRIMARY KEY,
  exhibit_id   INT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,       -- path inside the Supabase Storage bucket
  alt_en       TEXT,
  alt_ar       TEXT,
  credit       TEXT,
  is_primary   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order   INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX exhibit_images_exhibit_idx ON exhibit_images (exhibit_id, sort_order);
CREATE UNIQUE INDEX exhibit_images_one_primary_uq ON exhibit_images (exhibit_id) WHERE is_primary;

CREATE TABLE facilities (
  id                 SERIAL PRIMARY KEY,
  slug               TEXT NOT NULL UNIQUE,
  category_id        INT REFERENCES categories(id) ON DELETE SET NULL,
  location_id        INT REFERENCES museum_locations(id) ON DELETE SET NULL,
  name_en            TEXT NOT NULL,
  name_ar            TEXT NOT NULL,
  description_en     TEXT,
  description_ar     TEXT,
  needs_verification BOOLEAN NOT NULL DEFAULT TRUE,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX facilities_category_idx ON facilities (category_id);

CREATE TABLE faqs (
  id                 SERIAL PRIMARY KEY,
  category_id        INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  question_en        TEXT NOT NULL,
  question_ar        TEXT NOT NULL,
  answer_en          TEXT NOT NULL,
  answer_ar          TEXT NOT NULL,
  sort_order         INT NOT NULL DEFAULT 0,
  needs_verification BOOLEAN NOT NULL DEFAULT FALSE,
  is_published       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX faqs_category_idx    ON faqs (category_id, sort_order);
CREATE INDEX faqs_question_en_trgm ON faqs USING gin (question_en gin_trgm_ops);
CREATE INDEX faqs_question_ar_trgm ON faqs USING gin (question_ar gin_trgm_ops);

CREATE TABLE visitor_information (
  id                 SERIAL PRIMARY KEY,
  info_key           TEXT NOT NULL UNIQUE,  -- tickets, opening_hours, parking, ...
  title_en           TEXT NOT NULL,
  title_ar           TEXT NOT NULL,
  content_en         TEXT,
  content_ar         TEXT,
  needs_verification BOOLEAN NOT NULL DEFAULT TRUE,
  last_verified_at   TIMESTAMPTZ,
  updated_by         UUID REFERENCES users(id) ON DELETE SET NULL,
  sort_order         INT NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audio_guides (
  id               SERIAL PRIMARY KEY,
  exhibit_id       INT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  lang             TEXT NOT NULL CHECK (lang IN ('en','ar')),
  storage_path     TEXT NOT NULL,
  duration_seconds INT,
  transcript       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (exhibit_id, lang)
);

CREATE TABLE qr_codes (
  id         SERIAL PRIMARY KEY,
  exhibit_id INT NOT NULL UNIQUE REFERENCES exhibits(id) ON DELETE CASCADE,
  code       TEXT NOT NULL UNIQUE,   -- opaque token embedded in the QR URL
  scan_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
