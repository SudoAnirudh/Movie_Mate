from fastapi import APIRouter, Query

from app.schemas import TmdbSearchResponse
from app.services.tmdb_service import search_tmdb_titles

router = APIRouter(prefix="/tmdb", tags=["tmdb"])


@router.get("/search", response_model=TmdbSearchResponse)
async def search_tmdb(q: str = Query(default="", min_length=0)) -> TmdbSearchResponse:
    """Search TMDB movies/TV shows with graceful fallback when key is unconfigured."""
    return await search_tmdb_titles(q)
