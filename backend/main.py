import httpx
import psycopg
from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.middleware.gzip import GZipMiddleware

from . import environment as env
from . import geography
from .recommend import assess
from .schema import Inputs, Site

app = FastAPI(title="SolarIQ", version="1.0")
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/geography")
def providers():
    return geography.available()


@app.post("/api/geography")
def inspect_site(p: Site, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return geography.context(p)


@app.get("/api/search")
def search(q: str = Query(min_length=2, max_length=180)):
    try:
        return env.search(q.strip())
    except (httpx.HTTPError, ValueError, KeyError, psycopg.Error):
        raise HTTPException(503, "Search is unavailable. Choose a city or pin the map.")


@app.post("/api/assess")
def calculate(p: Inputs):
    try:
        data = env.collect(p)
    except (httpx.HTTPError, ValueError, TypeError, KeyError, psycopg.Error):
        raise HTTPException(
            503,
            "Complete weather history is unavailable. Check the connection and retry.",
        )
    try:
        return assess(p, *data)
    except ValueError as e:
        raise HTTPException(422, str(e))


@app.post("/api/compare")
def compare(p: Inputs):
    return dict(nasa=env.optional(env.nasa, p), pvgis=env.optional(env.pvgis, p))
