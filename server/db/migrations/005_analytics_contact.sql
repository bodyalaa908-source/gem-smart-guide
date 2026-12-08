CREATE TABLE search_logs (
  id               BIGSERIAL PRIMARY KEY,
  user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
  query            TEXT NOT NULL,
  normalized_query TEXT NOT NULL,
  lang             TEXT CHECK (lang IN ('en','ar')),
  category         TEXT,
  result_count     INT NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX search_logs_norm_idx    ON search_logs (normalized_query);
CREATE INDEX search_logs_created_idx ON search_logs (created_at DESC);

CREATE TABLE contact_messages (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  subject    TEXT NOT NULL,
  message    TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX contact_messages_status_idx ON contact_messages (status, created_at DESC);
