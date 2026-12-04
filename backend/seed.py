from datetime import timedelta

from app.database import Base, SessionLocal, engine
from app.models import MediaItem, WatchLog, utc_now


def seed_database() -> None:
    """Populate SQLite with 8 sample titles and 5 weeks of watch logs if empty."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(MediaItem).count() > 0:
            print("Database already seeded; skipping.")
            return

        now = utc_now()
        sample_items = [
            MediaItem(
                title="Severance",
                director="Dan Erickson",
                media_type="tv_show",
                genre="Sci-Fi",
                platform="Apple TV+",
                status="watching",
                episodes_watched=6,
                total_episodes=19,
                rating=5,
                notes="Eerie office dystopia, razor-sharp pacing",
                review="A masterclass in slow-burn corporate surrealism with unforgettable cliffhangers.",
                created_at=now - timedelta(days=28),
                updated_at=now - timedelta(days=1),
            ),
            MediaItem(
                title="Dune: Part Two",
                director="Denis Villeneuve",
                media_type="movie",
                genre="Sci-Fi",
                platform="Netflix",
                status="completed",
                episodes_watched=1,
                total_episodes=1,
                rating=5,
                notes="Thunderous sound design and vast desert scale",
                review="Denis Villeneuve delivers a monumental sci-fi epic with breathtaking visuals and score.",
                created_at=now - timedelta(days=25),
                updated_at=now - timedelta(days=3),
            ),
            MediaItem(
                title="Fallout",
                director="Geneva Robertson-Dworet",
                media_type="tv_show",
                genre="Action",
                platform="Prime Video",
                status="watching",
                episodes_watched=5,
                total_episodes=8,
                rating=4,
                notes="Retro-futuristic humor meets wasteland grit",
                review="Surprisingly faithful adaptation balancing dark comedy with crisp world-building.",
                created_at=now - timedelta(days=21),
                updated_at=now - timedelta(days=2),
            ),
            MediaItem(
                title="The White Lotus",
                director="Mike White",
                media_type="tv_show",
                genre="Drama",
                platform="JioHotstar",
                status="completed",
                episodes_watched=13,
                total_episodes=13,
                rating=4,
                notes="Sharp satire and lush resort cinematography",
                review="Biting social satire wrapped in a sun-drenched mystery that keeps escalating.",
                created_at=now - timedelta(days=35),
                updated_at=now - timedelta(days=10),
            ),
            MediaItem(
                title="Oppenheimer",
                director="Christopher Nolan",
                media_type="movie",
                genre="Drama",
                platform="JioHotstar",
                status="completed",
                episodes_watched=1,
                total_episodes=1,
                rating=5,
                notes="Relentless editing and Cillian Murphy's intensity",
                review="A propulsive character study edited like a ticking clock from start to finish.",
                created_at=now - timedelta(days=30),
                updated_at=now - timedelta(days=14),
            ),
            MediaItem(
                title="Panchayat",
                director="Deepak Kumar Mishra",
                media_type="tv_show",
                genre="Comedy",
                platform="Prime Video",
                status="watching",
                episodes_watched=12,
                total_episodes=24,
                rating=5,
                notes="Warm, grounded humor and endearing village cast",
                review="Gentle, hilarious, and deeply human storytelling with effortless chemistry.",
                created_at=now - timedelta(days=18),
                updated_at=now - timedelta(days=4),
            ),
            MediaItem(
                title="3 Body Problem",
                director="David Benioff",
                media_type="tv_show",
                genre="Sci-Fi",
                platform="Netflix",
                status="wishlist",
                episodes_watched=0,
                total_episodes=8,
                rating=None,
                notes="Recommended by friends for hard sci-fi concepts",
                created_at=now - timedelta(days=12),
                updated_at=now - timedelta(days=12),
            ),
            MediaItem(
                title="Killers of the Flower Moon",
                director="Martin Scorsese",
                media_type="movie",
                genre="Drama",
                platform="Apple TV+",
                status="wishlist",
                episodes_watched=0,
                total_episodes=1,
                rating=None,
                notes="Weekend watch list",
                created_at=now - timedelta(days=7),
                updated_at=now - timedelta(days=7),
            ),
        ]

        db.add_all(sample_items)
        db.flush()

        # Seed 5 weeks of watch logs so the 6-week analytics chart is populated
        log_entries = [
            WatchLog(media_item_id=sample_items[3].id, episodes_delta=4, minutes_watched=180, logged_at=now - timedelta(days=32)),
            WatchLog(media_item_id=sample_items[4].id, episodes_delta=1, minutes_watched=120, logged_at=now - timedelta(days=26)),
            WatchLog(media_item_id=sample_items[0].id, episodes_delta=2, minutes_watched=90, logged_at=now - timedelta(days=21)),
            WatchLog(media_item_id=sample_items[5].id, episodes_delta=4, minutes_watched=180, logged_at=now - timedelta(days=15)),
            WatchLog(media_item_id=sample_items[2].id, episodes_delta=3, minutes_watched=135, logged_at=now - timedelta(days=10)),
            WatchLog(media_item_id=sample_items[1].id, episodes_delta=1, minutes_watched=120, logged_at=now - timedelta(days=6)),
            WatchLog(media_item_id=sample_items[0].id, episodes_delta=2, minutes_watched=90, logged_at=now - timedelta(days=2)),
            WatchLog(media_item_id=sample_items[2].id, episodes_delta=2, minutes_watched=90, logged_at=now - timedelta(days=1)),
        ]
        db.add_all(log_entries)
        db.commit()
        print("Seeded 8 media items and 8 watch logs.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
