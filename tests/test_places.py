import httpx
from fastapi.testclient import TestClient

from backend import environment, places
from backend.main import app


def test_state_index_contains_towns_in_all_districts():
    locations = [p for group in places.index().values() for p in group]
    assert len({district for _, district, _, _ in locations}) == 38
    assert all(8 < lat < 13.6 and 76 < lon < 80.4 for _, _, lat, lon in locations)


def test_town_search_does_not_need_external_geocoding(monkeypatch):
    def offline(*args):
        raise httpx.ConnectError("Unavailable")

    monkeypatch.setattr(environment, "cached", offline)
    client = TestClient(app)
    for query in ["Pollachi", "Pollachi, Tamil Nadu", "Pollachi, TN"]:
        rows = client.get("/api/search", params={"q": query}).json()
        assert len(rows) == 1
        assert rows[0]["lon"] == 77.0085
        assert "Coimbatore district" in rows[0]["name"]
    assert client.get("/api/search?q=110001").status_code == 503


def test_ambiguous_names_can_be_narrowed_by_district(monkeypatch):
    monkeypatch.setattr(environment, "cached", lambda *args: [{"name": "Other state"}])
    assert environment.search("Sivagiri") == [{"name": "Other state"}]
    assert len(environment.search("Sivagiri, Tamil Nadu")) > 1
    result = environment.search("Sivagiri, Erode, Tamil Nadu")
    assert len(result) == 1
    assert result[0]["lat"] == 11.12026
    hosur = environment.search("Hosur, Krishnagiri, TN")
    assert len({row["name"] for row in hosur}) == len(hosur)
