-- Many-to-many: a user can favourite many exhibits, an exhibit can be favourited by many users.
CREATE TABLE favorites (
  user_id    UUID NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  exhibit_id INT  NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, exhibit_id)
);
CREATE INDEX favorites_exhibit_idx ON favorites (exhibit_id);          -- "how many people saved this exhibit"
CREATE INDEX favorites_user_recent_idx ON favorites (user_id, created_at DESC); -- "my favourites, newest first"
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY; -- same policy as every table: the Supabase REST API exposes nothing
