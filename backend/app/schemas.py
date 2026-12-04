from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

MediaType = Literal["movie", "tv_show"]
WatchStatus = Literal["watching", "completed", "wishlist"]


class MediaItemCreate(BaseModel):
    """Payload for creating a movie or TV show entry."""

    title: str = Field(..., min_length=1, max_length=200)
    director: str = Field(..., min_length=1, max_length=150)
    media_type: MediaType
    genre: str = Field(..., min_length=1, max_length=100)
    platform: str = Field(..., min_length=1, max_length=80)
    status: WatchStatus = "wishlist"
    episodes_watched: int = Field(default=0, ge=0)
    total_episodes: int = Field(default=1, ge=1)
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str | None = None
    review: str | None = None
    poster_url: str | None = Field(default=None, max_length=500)
    tmdb_id: int | None = None

    @model_validator(mode="after")
    def validate_episodes(self) -> "MediaItemCreate":
        if self.media_type == "movie":
            self.total_episodes = 1
            if self.status == "completed":
                self.episodes_watched = 1
        if self.episodes_watched > self.total_episodes:
            raise ValueError("episodes_watched cannot exceed total_episodes")
        return self


class MediaItemUpdate(BaseModel):
    """Payload for partially updating a media item."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    director: str | None = Field(default=None, min_length=1, max_length=150)
    media_type: MediaType | None = None
    genre: str | None = Field(default=None, min_length=1, max_length=100)
    platform: str | None = Field(default=None, min_length=1, max_length=80)
    status: WatchStatus | None = None
    episodes_watched: int | None = Field(default=None, ge=0)
    total_episodes: int | None = Field(default=None, ge=1)
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str | None = None
    review: str | None = None
    poster_url: str | None = Field(default=None, max_length=500)
    tmdb_id: int | None = None


class MediaItemResponse(BaseModel):
    """Serialized media item returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    director: str
    media_type: MediaType
    genre: str
    platform: str
    status: WatchStatus
    episodes_watched: int
    total_episodes: int
    rating: int | None
    notes: str | None
    review: str | None
    poster_url: str | None
    tmdb_id: int | None
    created_at: datetime
    updated_at: datetime


class TmdbSearchResult(BaseModel):
    """Normalized TMDB search result for autofill."""

    tmdb_id: int
    title: str
    director: str
    media_type: MediaType
    genre: str
    total_episodes: int
    poster_url: str | None = None


class TmdbSearchResponse(BaseModel):
    """Response envelope for TMDB search."""

    source: Literal["tmdb", "fallback"]
    results: list[TmdbSearchResult]


class AnalyticsTotals(BaseModel):
    total_items: int
    watching: int
    completed: int
    wishlist: int
    minutes_30d: int


class WeeklyWatchPoint(BaseModel):
    week: str
    minutes: int
    episodes: int


class PlatformBreakdown(BaseModel):
    platform: str
    count: int


class CompletionEstimate(BaseModel):
    id: int
    title: str
    platform: str
    episodes_watched: int
    total_episodes: int
    episodes_left: int
    episodes_per_week: float
    estimated_days: int


class AnalyticsResponse(BaseModel):
    totals: AnalyticsTotals
    weekly_watch_time: list[WeeklyWatchPoint]
    by_platform: list[PlatformBreakdown]
    completion_estimates: list[CompletionEstimate]


class AiRecommendation(BaseModel):
    title: str
    director: str
    media_type: MediaType
    genre: str
    platform: str
    total_episodes: int
    reason: str


class RecommendResponse(BaseModel):
    source: Literal["llm", "fallback"]
    recommendations: list[AiRecommendation]


class ReviewDraftRequest(BaseModel):
    title: str = Field(..., min_length=1)
    media_type: MediaType
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str = Field(default="")


class ReviewDraftResponse(BaseModel):
    source: Literal["llm", "fallback"]
    review: str
