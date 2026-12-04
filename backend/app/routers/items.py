from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MediaItem, WatchLog
from app.schemas import MediaItemCreate, MediaItemResponse, MediaItemUpdate, MediaType, WatchStatus

router = APIRouter(prefix="/items", tags=["items"])


@router.get("", response_model=list[MediaItemResponse])
def list_items(
    search: str | None = Query(default=None),
    status_filter: WatchStatus | None = Query(default=None, alias="status"),
    platform: str | None = Query(default=None),
    genre: str | None = Query(default=None),
    media_type: MediaType | None = Query(default=None),
    sort: Literal["updated_at", "rating", "title"] = Query(default="updated_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
) -> list[MediaItem]:
    """List media items with optional multi-facet filtering and sorting."""
    query = db.query(MediaItem)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(or_(MediaItem.title.ilike(pattern), MediaItem.director.ilike(pattern)))
    if status_filter:
        query = query.filter(MediaItem.status == status_filter)
    if platform and platform.strip():
        query = query.filter(MediaItem.platform == platform.strip())
    if genre and genre.strip():
        query = query.filter(MediaItem.genre == genre.strip())
    if media_type:
        query = query.filter(MediaItem.media_type == media_type)

    sort_col = getattr(MediaItem, sort)
    direction = asc(sort_col) if order == "asc" else desc(sort_col)
    if sort == "rating":
        direction = direction.nulls_last()

    return query.order_by(direction, desc(MediaItem.id)).all()


@router.post("", response_model=MediaItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(payload: MediaItemCreate, db: Session = Depends(get_db)) -> MediaItem:
    """Create a new movie or TV show in the collection."""
    item = MediaItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("/{item_id}", response_model=MediaItemResponse)
def get_item(item_id: int, db: Session = Depends(get_db)) -> MediaItem:
    """Retrieve a single media item by ID."""
    item = db.get(MediaItem, item_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media item not found")
    return item


@router.patch("/{item_id}", response_model=MediaItemResponse)
def update_item(item_id: int, payload: MediaItemUpdate, db: Session = Depends(get_db)) -> MediaItem:
    """Partially update a media item and record watch logs on positive progress."""
    item = db.get(MediaItem, item_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media item not found")

    prev_episodes = item.episodes_watched
    prev_status = item.status
    updates = payload.model_dump(exclude_unset=True)

    target_media_type = updates.get("media_type", item.media_type)
    target_total = 1 if target_media_type == "movie" else updates.get("total_episodes", item.total_episodes)
    target_status = updates.get("status", item.status)
    target_episodes = updates.get("episodes_watched", item.episodes_watched)

    if target_media_type == "movie" and target_status == "completed" and "episodes_watched" not in updates:
        target_episodes = 1

    if target_episodes > target_total:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="episodes_watched cannot exceed total_episodes",
        )

    for key, value in updates.items():
        setattr(item, key, value)

    if target_media_type == "movie":
        item.total_episodes = 1
        item.episodes_watched = target_episodes

    # Record automatic WatchLog on positive progress
    episodes_delta = item.episodes_watched - prev_episodes
    movie_completed_transition = (
        item.media_type == "movie" and prev_status != "completed" and item.status == "completed"
    )

    if episodes_delta > 0:
        minutes = 120 * episodes_delta if item.media_type == "movie" else 45 * episodes_delta
        db.add(
            WatchLog(
                media_item_id=item.id,
                episodes_delta=episodes_delta,
                minutes_watched=minutes,
            )
        )
    elif movie_completed_transition:
        db.add(
            WatchLog(
                media_item_id=item.id,
                episodes_delta=1,
                minutes_watched=120,
            )
        )

    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: int, db: Session = Depends(get_db)) -> Response:
    """Delete a media item and cascade-remove its watch logs."""
    item = db.get(MediaItem, item_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media item not found")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
