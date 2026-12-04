import json
import re
from typing import Any

import httpx

from app.config import settings
from app.models import MediaItem
from app.schemas import AiRecommendation, RecommendResponse, ReviewDraftResponse

OPENAI_COMPAT_PROVIDERS: dict[str, tuple[str, str]] = {
    "nvidia": ("https://integrate.api.nvidia.com/v1/chat/completions", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    "openai": ("https://api.openai.com/v1/chat/completions", "gpt-4o-mini"),
    "groq": ("https://api.groq.com/openai/v1/chat/completions", "llama-3.1-8b-instant"),
}

FALLBACK_CATALOG: list[dict[str, Any]] = [
    {
        "title": "Dark",
        "director": "Baran bo Odar",
        "media_type": "tv_show",
        "genre": "Sci-Fi",
        "platform": "Netflix",
        "total_episodes": 26,
    },
    {
        "title": "Arrival",
        "director": "Denis Villeneuve",
        "media_type": "movie",
        "genre": "Sci-Fi",
        "platform": "Prime Video",
        "total_episodes": 1,
    },
    {
        "title": "Blade Runner 2049",
        "director": "Denis Villeneuve",
        "media_type": "movie",
        "genre": "Sci-Fi",
        "platform": "Netflix",
        "total_episodes": 1,
    },
    {
        "title": "Andor",
        "director": "Tony Gilroy",
        "media_type": "tv_show",
        "genre": "Sci-Fi",
        "platform": "JioHotstar",
        "total_episodes": 12,
    },
    {
        "title": "Shogun",
        "director": "Rachel Kondo",
        "media_type": "tv_show",
        "genre": "Drama",
        "platform": "JioHotstar",
        "total_episodes": 10,
    },
    {
        "title": "The Bear",
        "director": "Christopher Storer",
        "media_type": "tv_show",
        "genre": "Drama",
        "platform": "JioHotstar",
        "total_episodes": 28,
    },
    {
        "title": "Succession",
        "director": "Jesse Armstrong",
        "media_type": "tv_show",
        "genre": "Drama",
        "platform": "JioHotstar",
        "total_episodes": 39,
    },
    {
        "title": "Past Lives",
        "director": "Celine Song",
        "media_type": "movie",
        "genre": "Drama",
        "platform": "MUBI",
        "total_episodes": 1,
    },
    {
        "title": "Zodiac",
        "director": "David Fincher",
        "media_type": "movie",
        "genre": "Thriller",
        "platform": "Prime Video",
        "total_episodes": 1,
    },
    {
        "title": "Mindhunter",
        "director": "Joe Penhall",
        "media_type": "tv_show",
        "genre": "Thriller",
        "platform": "Netflix",
        "total_episodes": 19,
    },
    {
        "title": "Slow Horses",
        "director": "Will Smith",
        "media_type": "tv_show",
        "genre": "Thriller",
        "platform": "Apple TV+",
        "total_episodes": 24,
    },
    {
        "title": "Fleabag",
        "director": "Phoebe Waller-Bridge",
        "media_type": "tv_show",
        "genre": "Comedy",
        "platform": "Prime Video",
        "total_episodes": 12,
    },
    {
        "title": "Everything Everywhere All at Once",
        "director": "Daniel Kwan",
        "media_type": "movie",
        "genre": "Action",
        "platform": "Prime Video",
        "total_episodes": 1,
    },
    {
        "title": "Spider-Man: Across the Spider-Verse",
        "director": "Joaquim Dos Santos",
        "media_type": "movie",
        "genre": "Animation",
        "platform": "Netflix",
        "total_episodes": 1,
    },
    {
        "title": "Free Solo",
        "director": "Elizabeth Chai Vasarhelyi",
        "media_type": "movie",
        "genre": "Documentary",
        "platform": "JioHotstar",
        "total_episodes": 1,
    },
]


def _extract_json_text(raw: str) -> str:
    """Strip optional markdown code fences around JSON payloads."""
    cleaned = raw.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


async def _call_llm(prompt: str) -> str | None:
    """Call configured LLM provider (nvidia, gemini, openai, groq) and return raw text."""
    api_key = settings.llm_api_key.strip()
    if not api_key:
        return None

    provider = settings.llm_provider.strip().lower() or "nvidia"

    try:
        async with httpx.AsyncClient(timeout=35.0) as client:
            if provider in OPENAI_COMPAT_PROVIDERS:
                url, default_model = OPENAI_COMPAT_PROVIDERS[provider]
                model = settings.llm_model.strip() or default_model
                resp = await client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "messages": [
                            {
                                "role": "system",
                                "content": "You are a concise movie and TV assistant. Follow formatting instructions strictly.",
                            },
                            {"role": "user", "content": prompt},
                        ],
                        "temperature": 0.4,
                        "max_tokens": 1500,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                content = data["choices"][0]["message"].get("content")
                return content.strip() if content else None

            if provider == "gemini":
                model = settings.llm_model.strip() or "gemini-2.5-flash"
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
                resp = await client.post(
                    url,
                    params={"key": api_key},
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {"temperature": 0.4},
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception:
        return None

    return None


def _fallback_recommendations(library_items: list[MediaItem]) -> RecommendResponse:
    """Deterministically rank curated catalog items by genre/director overlap."""
    existing_titles = {item.title.strip().lower() for item in library_items}
    favorites = [
        item for item in library_items if (item.rating is not None and item.rating >= 4) or item.status == "completed"
    ]
    fav_genres = {item.genre.strip().lower() for item in favorites}
    fav_directors = {item.director.strip().lower() for item in favorites}

    scored: list[tuple[int, dict[str, Any], str]] = []
    for candidate in FALLBACK_CATALOG:
        if candidate["title"].strip().lower() in existing_titles:
            continue
        score = 0
        reasons: list[str] = []
        if candidate["genre"].lower() in fav_genres:
            score += 2
            reasons.append(f"matches your interest in {candidate['genre']}")
        if candidate["director"].lower() in fav_directors:
            score += 3
            reasons.append(f"is directed/created by {candidate['director']}")

        reason_text = (
            f"Recommended because it {' and '.join(reasons)}."
            if reasons
            else f"Critically acclaimed {candidate['genre']} pick available on {candidate['platform']}."
        )
        scored.append((score, candidate, reason_text))

    scored.sort(key=lambda entry: entry[0], reverse=True)
    picks = [
        AiRecommendation(
            title=entry[1]["title"],
            director=entry[1]["director"],
            media_type=entry[1]["media_type"],
            genre=entry[1]["genre"],
            platform=entry[1]["platform"],
            total_episodes=entry[1]["total_episodes"],
            reason=entry[2],
        )
        for entry in scored[:3]
    ]
    return RecommendResponse(source="fallback", recommendations=picks)


async def generate_recommendations(library_items: list[MediaItem]) -> RecommendResponse:
    """Return 3 personalized recommendations via LLM or deterministic fallback."""
    favorites = [
        item for item in library_items if (item.rating is not None and item.rating >= 4) or item.status == "completed"
    ]
    seed_summary = ", ".join(
        f"{item.title} ({item.genre}, {item.media_type}, rated {item.rating or 'unrated'}/5, dir. {item.director})"
        for item in (favorites or library_items)[:8]
    )
    exclude_titles = ", ".join(item.title for item in library_items)

    prompt = (
        "Based on this user's watch history: "
        f"[{seed_summary or 'General acclaim across Sci-Fi, Drama, Thriller'}]. "
        f"Do NOT recommend any of these existing titles: [{exclude_titles}]. "
        "Return ONLY a valid JSON array of exactly 3 objects with keys: "
        '"title", "director", "media_type" ("movie" or "tv_show"), "genre", "platform", '
        '"total_episodes" (integer >= 1, 1 for movies), "reason" (1 concise sentence).'
    )

    raw_response = await _call_llm(prompt)
    if raw_response:
        try:
            parsed = json.loads(_extract_json_text(raw_response))
            if isinstance(parsed, dict) and "recommendations" in parsed:
                parsed = parsed["recommendations"]
            if isinstance(parsed, list) and len(parsed) >= 1:
                existing_lower = {item.title.strip().lower() for item in library_items}
                recs: list[AiRecommendation] = []
                for entry in parsed:
                    if str(entry.get("title", "")).strip().lower() in existing_lower:
                        continue
                    media_type = "tv_show" if entry.get("media_type") == "tv_show" else "movie"
                    total_ep = 1 if media_type == "movie" else max(int(entry.get("total_episodes") or 1), 1)
                    recs.append(
                        AiRecommendation(
                            title=str(entry["title"]).strip(),
                            director=str(entry.get("director", "Unknown")).strip(),
                            media_type=media_type,
                            genre=str(entry.get("genre", "Drama")).strip(),
                            platform=str(entry.get("platform", "Netflix")).strip(),
                            total_episodes=total_ep,
                            reason=str(entry.get("reason", "Fits your recent watch history.")).strip(),
                        )
                    )
                    if len(recs) == 3:
                        break
                if recs:
                    return RecommendResponse(source="llm", recommendations=recs)
        except Exception:
            pass

    return _fallback_recommendations(library_items)


async def generate_review_draft(
    title: str,
    media_type: str,
    rating: int | None,
    notes: str,
) -> ReviewDraftResponse:
    """Turn rough bullet notes and optional rating into a 2-3 sentence review."""
    rating_desc = f"{rating}/5 stars" if rating is not None else "no numeric rating yet"
    clean_notes = notes.strip()

    prompt = (
        f"Write a polished 2 to 3 sentence personal review for the {media_type.replace('_', ' ')} "
        f'"{title}" ({rating_desc}). '
        f"Incorporate these rough notes: {clean_notes or 'engaging pacing, memorable performances, and strong atmosphere'}. "
        "Return only the review text without quotes or headings."
    )

    raw_response = await _call_llm(prompt)
    if raw_response:
        cleaned = raw_response.strip().strip('"')
        if cleaned:
            return ReviewDraftResponse(source="llm", review=cleaned)

    # Deterministic local fallback
    kind_label = "series" if media_type == "tv_show" else "film"
    if clean_notes:
        normalized_notes = clean_notes.rstrip(".")
        rating_clause = f" Earning a {rating}/5 rating, it" if rating is not None else " It"
        fallback_text = (
            f"{title} is a memorable {kind_label} that stands out for its {normalized_notes.lower()}. "
            f"{rating_clause} delivers a cohesive experience worth adding to any watchlist."
        ).replace("  ", " ")
    else:
        rating_clause = f"Rated {rating}/5, " if rating is not None else ""
        fallback_text = (
            f"{rating_clause}{title} offers a compelling {kind_label} experience with strong craft and pacing. "
            "It leaves a lasting impression and is easy to recommend."
        )

    return ReviewDraftResponse(source="fallback", review=fallback_text)
