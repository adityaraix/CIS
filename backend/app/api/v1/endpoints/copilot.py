"""
Agent Copilot endpoints — AI-assisted drafting and suggestions.
"""

from uuid import UUID
from typing import List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.copilot import DraftRequest, DraftResponse, KBSearchRequest, KBArticleResponse, CopilotSuggestion
from app.middleware.auth import get_current_user, require_agent

router = APIRouter(prefix="/copilot", tags=["Agent Copilot"])


class DraftReplyRequest(BaseModel):
    """Simplified request used by the frontend ticket detail page."""
    ticket_id: UUID
    tone: str = "professional"


@router.post("/draft-reply")
async def generate_draft_reply(
    payload: DraftReplyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate an AI draft reply (frontend-friendly alias for /draft)."""
    from app.services.copilot.draft_generator import DraftGenerator
    generator = DraftGenerator(db)
    result = await generator.generate_draft(
        ticket_id=payload.ticket_id,
        agent_instructions=None,
        tone=payload.tone,
        include_kb=True,
    )
    return {
        "draft_text": result.get("draft_text", ""),
        "tone_used": result.get("tone_used", payload.tone),
        "confidence_score": result.get("confidence_score", 0.8),
    }


@router.post("/suggest-kb")
async def suggest_kb(
    payload: DraftReplyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Suggest KB articles for a ticket."""
    from app.services.copilot.draft_generator import DraftGenerator
    generator = DraftGenerator(db)
    result = await generator.generate_draft(
        ticket_id=payload.ticket_id,
        agent_instructions=None,
        tone="professional",
        include_kb=True,
    )
    return {"suggested_kb_articles": result.get("suggested_kb_articles", [])}


@router.post("/suggest-actions")
async def suggest_actions(
    payload: DraftReplyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Suggest next actions for resolving a ticket."""
    from app.services.copilot.draft_generator import DraftGenerator
    generator = DraftGenerator(db)
    result = await generator.generate_draft(
        ticket_id=payload.ticket_id,
        agent_instructions=None,
        tone="professional",
        include_kb=False,
    )
    missing = result.get("missing_info", [])
    return {
        "suggested_actions": missing if missing else [
            "Review ticket history for context",
            "Check SLA deadline",
            "Send acknowledgment reply",
        ]
    }


@router.post("/draft", response_model=DraftResponse)
async def generate_draft(
    payload: DraftRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Generate an AI-powered draft response for a ticket."""
    from app.services.copilot.draft_generator import DraftGenerator
    generator = DraftGenerator(db)

    result = await generator.generate_draft(
        ticket_id=payload.ticket_id,
        agent_instructions=payload.agent_instructions,
        tone=payload.tone,
        include_kb=payload.include_kb_articles,
    )

    return DraftResponse(
        draft_text=result.get("draft_text", ""),
        tone_used=result.get("tone_used", payload.tone),
        suggested_kb_articles=result.get("suggested_kb_articles", []),
        detected_missing_info=result.get("missing_info", []),
        sla_warning=result.get("sla_warning"),
        confidence_score=result.get("confidence_score", 0.8),
    )


@router.get("/suggestions/{ticket_id}", response_model=List[CopilotSuggestion])
async def get_suggestions(
    ticket_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Get real-time suggestions for an agent working on a ticket."""
    from app.services.copilot.draft_generator import DraftGenerator
    generator = DraftGenerator(db)
    suggestions = await generator.get_suggestions(ticket_id)
    return [CopilotSuggestion(**s) for s in suggestions]


@router.post("/kb-search", response_model=List[KBArticleResponse])
async def search_knowledge_base(
    payload: KBSearchRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Search knowledge base articles."""
    from app.services.copilot.draft_generator import DraftGenerator
    generator = DraftGenerator(db)
    articles = await generator._find_relevant_articles(payload.query, "", payload.limit)
    return [
        KBArticleResponse(
            id=a.id,
            title=a.title,
            content=a.content,
            category=a.category,
            relevance_score=0.8,  # Simplified for now
        )
        for a in articles
    ]
