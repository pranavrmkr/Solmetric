"""Cache public grids by rounded coordinates. Never persist an assessment."""

import hashlib
import json
import os
import sqlite3
import time
import zlib
from contextlib import closing
from pathlib import Path

import psycopg
from dotenv import load_dotenv

load_dotenv()


def cached(source, params, ttl, fetch):
    key = hashlib.sha256(
        json.dumps([source, params], sort_keys=True).encode()
    ).hexdigest()
    now = int(time.time())
    url = os.getenv("DATABASE_URL")
    path = Path(os.getenv("SOLAR_CACHE", ".local/weather.sqlite"))
    if url:
        with psycopg.connect(url) as db:
            row = db.execute(
                "SELECT payload FROM environmental_cache WHERE key=%s AND fetched>%s",
                (key, now - ttl),
            ).fetchone()
    else:
        path.parent.mkdir(exist_ok=True, parents=True)
        with closing(sqlite3.connect(path)) as db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY, fetched INT,payload BLOB)"
            )
            row = db.execute(
                "SELECT payload FROM cache WHERE key=? AND fetched>?", (key, now - ttl)
            ).fetchone()
    if row:
        return json.loads(zlib.decompress(row[0]))
    data = fetch()
    blob = zlib.compress(json.dumps(data).encode())
    if url:
        lat = params.get("latitude", params.get("lat"))
        lon = params.get("longitude", params.get("lon"))
        with psycopg.connect(url) as db:
            db.execute(
                """INSERT INTO environmental_cache VALUES (%s,%s, ST_SetSRID(ST_MakePoint(%s::float8,%s::float8),4326),%s,%s)
            ON CONFLICT(key) DO UPDATE SET fetched=EXCLUDED.fetched,payload=EXCLUDED.payload""",
                (key, source, lon, lat, now, blob),
            )
    else:
        with closing(sqlite3.connect(path)) as db:
            db.execute("INSERT OR REPLACE INTO cache VALUES (?,?,?)", (key, now, blob))
            db.commit()
    return data
