CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS environmental_cache (
  key text PRIMARY KEY,
  source text NOT NULL,
  location geography(Point,4326),
  fetched bigint NOT NULL,
  payload bytea NOT NULL
);
CREATE INDEX IF NOT EXISTS environmental_location ON environmental_cache USING gist(location);
