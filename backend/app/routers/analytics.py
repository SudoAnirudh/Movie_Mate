import math
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MediaItem, WatchLog
from app.schemas import (
    AnalyticsResponse,
    AnalyticsTotals,
    CompletionEstimate,
    PlatformBreakdown,
    WeeklyWatchPoint,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


def _week_start(dt: datetime) -> datetime:
    """Return Monday 00:00:00 of the ISO week containing dt."""
    monday = dt - timedelta(days=dt.weekday())
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)


@router.get("", response_model=AnalyticsResponse)
def get_analytics(db: Session = Depends(get_db)) -> AnalyticsResponse:
    """Compute library totals, 6-week watch-time trend, platform breakdown, and TV completion estimates."""
    items = db.query(MediaItem).all()
    logs = db.query(WatchLog).all()

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    cutoff_30d = now - timedelta(days=30)
    cutoff_28d = now - timedelta(days=28)

    # Totals
    status_counts = Counter(item.status for item in items)
    minutes_30d = sum(log.minutes_watched for log in logs if log.logged_at >= cutoff_30d)
    totals = AnalyticsTotals(
        total_items=len(items),
        watching=status_counts.get("watching", 0),
        completed=status_counts.get("completed", 0),
        wishlist=status_counts.get("wishlist", 0),
        minutes_30d=minutes_30d,
    )

    # Zero-filled 6-week ISO timeline (oldest -> newest)
    current_week = _week_start(now)
    week_starts = [current_week - timedelta(weeks=offset) for offset in range(5, -1, -1)]
    weekly_buckets: dict[datetime, dict[str, int]] = {
        ws: {"minutes": 0, "episodes": 0} for ws in week_starts
    }
    for log in logs:
        ws = _week_start(log.logged_at)
        if ws in weekly_buckets:
            weekly_buckets[ws]["minutes"] += log.minutes_watched
            weekly_buckets[ws]["episodes"] += log.episodes_delta

    weekly_watch_time = [
        WeeklyWatchPoint(
            week=ws.strftime("%b %d"),
            minutes=weekly_buckets[ws]["minutes"],
            episodes=weekly_buckets[ws]["episodes"],
        )
        for ws in week_starts
    ]

    # Platform breakdown
    platform_counts: dict[str, int] = defaultdict(int)
    for item in items:
        platform_counts[item.platform] += 1
    by_platform = [
        PlatformBreakdown(platform=plat, count=cnt)
        for plat, cnt in sorted(platform_counts.items(), key=lambda pair: (-pair[1], pair[0]))
    ]

    # Completion estimates for active TV shows
    episodes_28d = sum(log.episodes_delta for log in logs if log.logged_at >= cutoff_28d)
    pace_eps_per_week = max(round(episodes_28d / 4.0, 1), 2.0)

    completion_estimates: list[CompletionEstimate] = []
    for item in items:
        if item.media_type == "tv_show" and item.status == "watching":
            episodes_left = max(item.total_episodes - item.episodes_watched, 0)
            if episodes_left == 0:
                continue
            estimated_days = math.ceil((episodes_left / pace_eps_per_week) * 7)
            completion_estimates.append(
                CompletionEstimate(
                    id=item.id,
                    title=item.title,
                    platform=item.platform,
                    episodes_watched=item.episodes_watched,
                    total_episodes=item.total_episodes,
                    episodes_left=episodes_left,
                    episodes_per_week=pace_eps_per_week,
                    estimated_days=estimated_days,
                )
            )

    return AnalyticsResponse(
        totals=totals,
        weekly_watch_time=weekly_watch_time,
        by_platform=by_platform,
        completion_estimates=completion_estimates,
    )
