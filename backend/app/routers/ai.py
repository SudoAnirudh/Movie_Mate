from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MediaItem
from app.schemas import RecommendResponse, ReviewDraftRequest, ReviewDraftResponse
from app.services.ai_service import generate_recommendations, generate_review_draft

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/recommend", response_model=RecommendResponse)
async def recommend_titles(db: Session = Depends(get_db)) -> RecommendResponse:
    """Return 3 personalized recommendations grounded in the user's library."""
    items = db.query(MediaItem).all()
    return await generate_recommendations(items)


@router.post("/review", response_model=ReviewDraftResponse)
async def draft_review(payload: ReviewDraftRequest) -> ReviewDraftResponse:
    """Generate a concise 2-3 sentence review draft from user notes and rating."""
    return await generate_review_draft(
        title=payload.title,
        media_type=payload.media_type,
        rating=payload.rating,
        notes=payload.notes,
    )
