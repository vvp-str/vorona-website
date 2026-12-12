CREATE TABLE managed_media (
  media_id bigint PRIMARY KEY REFERENCES media_files(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  ready boolean NOT NULL DEFAULT false,
  collection_id bigint REFERENCES wallpaper_collections(id) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE media_delete_queue (
  storage_key text PRIMARY KEY,
  queued_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX managed_media_collection_idx ON managed_media(collection_id);
CREATE INDEX managed_media_expiry_idx ON managed_media(expires_at) WHERE collection_id IS NULL;
