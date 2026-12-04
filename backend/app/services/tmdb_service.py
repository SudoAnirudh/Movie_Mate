import asyncio
from typing import Any

import httpx

from app.config import settings
from app.schemas import TmdbSearchResponse, TmdbSearchResult

TMDB_BASE_URL = "https://api.themoviedb.org/3"
TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w342"


async def _enrich_movie(client: httpx.AsyncClient, tmdb_id: int, api_key: str) -> dict[str, Any]:
    resp = await client.get(
        f"{TMDB_BASE_URL}/movie/{tmdb_id}",
        params={"api_key": api_key, "append_to_response": "credits"},
    )
    resp.raise_for_status()
    data = resp.json()
    crew = data.get("credits", {}).get("crew", [])
    directors = [person.get("name") for person in crew if person.get("job") == "Director" and person.get("name")]
    genres = [g.get("name") for g in data.get("genres", []) if g.get("name")]
    return {
        "director": directors[0] if directors else "Unknown Director",
        "genre": genres[0] if genres else "Drama",
        "total_episodes": 1,
    }


async def _enrich_tv(client: httpx.AsyncClient, tmdb_id: int, api_key: str) -> dict[str, Any]:
    resp = await client.get(
        f"{TMDB_BASE_URL}/tv/{tmdb_id}",
        params={"api_key": api_key},
    )
    resp.raise_for_status()
    data = resp.json()
    creators = [c.get("name") for c in data.get("created_by", []) if c.get("name")]
    genres = [g.get("name") for g in data.get("genres", []) if g.get("name")]
    episodes = data.get("number_of_episodes") or 1
    return {
        "director": creators[0] if creators else "Unknown Creator",
        "genre": genres[0] if genres else "Drama",
        "total_episodes": max(int(episodes), 1),
    }


async def search_tmdb_titles(query: str) -> TmdbSearchResponse:
    """Search TMDB multi endpoint and enrich top 5 movie/TV results."""
    api_key = settings.tmdb_api_key.strip()
    if not api_key or not query.strip():
        return TmdbSearchResponse(source="fallback", results=[])

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            search_resp = await client.get(
                f"{TMDB_BASE_URL}/search/multi",
                params={"api_key": api_key, "query": query.strip(), "include_adult": "false"},
            )
            search_resp.raise_for_status()
            raw_results = [
                item
                for item in search_resp.json().get("results", [])
                if item.get("media_type") in {"movie", "tv"}
            ][:5]

            if not raw_results:
                return TmdbSearchResponse(source="tmdb", results=[])

            tasks = [
                _enrich_movie(client, item["id"], api_key)
                if item["media_type"] == "movie"
                else _enrich_tv(client, item["id"], api_key)
                for item in raw_results
            ]
            enriched_list = await asyncio.gather(*tasks, return_exceptions=True)

            results: list[TmdbSearchResult] = []
            for item, extra in zip(raw_results, enriched_list):
                if isinstance(extra, Exception):
                    extra = {"director": "Unknown", "genre": "Drama", "total_episodes": 1}
                poster_path = item.get("poster_path")
                results.append(
                    TmdbSearchResult(
                        tmdb_id=item["id"],
                        title=item.get("title") or item.get("name") or "Untitled",
                        director=extra["director"],
                        media_type="movie" if item["media_type"] == "movie" else "tv_show",
                        genre=extra["genre"],
                        total_episodes=extra["total_episodes"],
                        poster_url=f"{TMDB_IMAGE_BASE}{poster_path}" if poster_path else None,
                    )
                )

            return TmdbSearchResponse(source="tmdb", results=results)
    except Exception:
        return TmdbSearchResponse(source="fallback", results=[])
