import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client():
    """Provide a TestClient backed by an isolated in-memory SQLite database."""
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


def test_health_check(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_create_and_filter_items(client: TestClient):
    movie_payload = {
        "title": "Inception",
        "director": "Christopher Nolan",
        "media_type": "movie",
        "genre": "Sci-Fi",
        "platform": "Netflix",
        "status": "completed",
        "rating": 5,
    }
    tv_payload = {
        "title": "Severance",
        "director": "Dan Erickson",
        "media_type": "tv_show",
        "genre": "Thriller",
        "platform": "Apple TV+",
        "status": "watching",
        "episodes_watched": 3,
        "total_episodes": 9,
        "rating": 4,
    }

    r1 = client.post("/api/items", json=movie_payload)
    assert r1.status_code == 201
    assert r1.json()["episodes_watched"] == 1
    assert r1.json()["total_episodes"] == 1

    r2 = client.post("/api/items", json=tv_payload)
    assert r2.status_code == 201

    # Filter by status and search
    watching = client.get("/api/items", params={"status": "watching"}).json()
    assert len(watching) == 1
    assert watching[0]["title"] == "Severance"

    search_nolan = client.get("/api/items", params={"search": "nolan"}).json()
    assert len(search_nolan) == 1
    assert search_nolan[0]["title"] == "Inception"

    # Sort by title asc
    sorted_asc = client.get("/api/items", params={"sort": "title", "order": "asc"}).json()
    assert [item["title"] for item in sorted_asc] == ["Inception", "Severance"]


def test_episode_validation_and_watch_log_analytics(client: TestClient):
    invalid = client.post(
        "/api/items",
        json={
            "title": "Bad Show",
            "director": "Nobody",
            "media_type": "tv_show",
            "genre": "Drama",
            "platform": "Netflix",
            "status": "watching",
            "episodes_watched": 12,
            "total_episodes": 10,
        },
    )
    assert invalid.status_code == 422

    created = client.post(
        "/api/items",
        json={
            "title": "Andor",
            "director": "Tony Gilroy",
            "media_type": "tv_show",
            "genre": "Sci-Fi",
            "platform": "JioHotstar",
            "status": "watching",
            "episodes_watched": 2,
            "total_episodes": 12,
        },
    ).json()

    # Increment episodes by 2 -> should create WatchLog of 90 mins
    patched = client.patch(f"/api/items/{created['id']}", json={"episodes_watched": 4})
    assert patched.status_code == 200
    assert patched.json()["episodes_watched"] == 4

    # Exceeding total_episodes should return 422
    over = client.patch(f"/api/items/{created['id']}", json={"episodes_watched": 99})
    assert over.status_code == 422

    analytics = client.get("/api/analytics").json()
    assert analytics["totals"]["total_items"] == 1
    assert analytics["totals"]["watching"] == 1
    assert analytics["totals"]["minutes_30d"] == 90
    assert len(analytics["weekly_watch_time"]) == 6
    assert len(analytics["completion_estimates"]) == 1
    assert analytics["completion_estimates"][0]["episodes_left"] == 8


def test_delete_item(client: TestClient):
    created = client.post(
        "/api/items",
        json={
            "title": "Temp Movie",
            "director": "Director",
            "media_type": "movie",
            "genre": "Drama",
            "platform": "MUBI",
            "status": "wishlist",
        },
    ).json()

    deleted = client.delete(f"/api/items/{created['id']}")
    assert deleted.status_code == 204
    assert client.get(f"/api/items/{created['id']}").status_code == 404


def test_tmdb_and_ai_fallbacks(client: TestClient, monkeypatch):
    from app.services import tmdb_service

    monkeypatch.setattr(settings, "tmdb_api_key", "")
    monkeypatch.setattr(settings, "llm_api_key", "")

    async def fake_itunes(_query: str):
        return []

    monkeypatch.setattr(tmdb_service, "_search_itunes", fake_itunes)

    tmdb_resp = client.get("/api/tmdb/search", params={"q": "Severance"})
    assert tmdb_resp.status_code == 200
    assert tmdb_resp.json() == {"source": "fallback", "results": []}

    # Seed one item ("Dark") so recommendations exclude it
    client.post(
        "/api/items",
        json={
            "title": "Dark",
            "director": "Baran bo Odar",
            "media_type": "tv_show",
            "genre": "Sci-Fi",
            "platform": "Netflix",
            "status": "completed",
            "episodes_watched": 26,
            "total_episodes": 26,
            "rating": 5,
        },
    )

    rec_resp = client.post("/api/ai/recommend")
    assert rec_resp.status_code == 200
    rec_data = rec_resp.json()
    assert rec_data["source"] == "fallback"
    assert len(rec_data["recommendations"]) == 3
    assert all(rec["title"] != "Dark" for rec in rec_data["recommendations"])

    rev_resp = client.post(
        "/api/ai/review",
        json={
            "title": "Dark",
            "media_type": "tv_show",
            "rating": 5,
            "notes": "brilliant time-travel puzzle and moody score",
        },
    )
    assert rev_resp.status_code == 200
    assert rev_resp.json()["source"] == "fallback"
    assert "Dark" in rev_resp.json()["review"]
