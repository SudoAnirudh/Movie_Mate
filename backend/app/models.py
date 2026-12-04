from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    """Return naive UTC datetime compatible with SQLite storage."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class MediaItem(Base):
    """Movie or TV show tracked in the user's collection."""

    __tablename__ = "media_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    director: Mapped[str] = mapped_column(String(150), nullable=False)
    media_type: Mapped[str] = mapped_column(String(20), nullable=False)
    genre: Mapped[str] = mapped_column(String(100), nullable=False)
    platform: Mapped[str] = mapped_column(String(80), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="wishlist")
    episodes_watched: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_episodes: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    review: Mapped[str | None] = mapped_column(Text, nullable=True)
    poster_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    tmdb_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utc_now, onupdate=utc_now, nullable=False
    )

    watch_logs: Mapped[list["WatchLog"]] = relationship(
        back_populates="media_item",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class WatchLog(Base):
    """Timestamped log entry recording episode or movie watch progress."""

    __tablename__ = "watch_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    media_item_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("media_items.id", ondelete="CASCADE"), nullable=False
    )
    episodes_delta: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    minutes_watched: Mapped[int] = mapped_column(Integer, nullable=False, default=45)
    logged_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False, index=True)

    media_item: Mapped["MediaItem"] = relationship(back_populates="watch_logs")
