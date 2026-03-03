"""
Knowledge Base Gap Detection endpoints.
Feature 7: Identify missing, outdated, or incomplete KB articles.
"""

from typing import List, Dict, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.middleware.auth import get_current_user, require_supervisor
from app.services.knowledge.gap_detector import GapDetector
from app.utils.audit_logger import log_action

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])


@router.post("/gaps/analyze")
async def analyze_kb_gaps(
    days: int = Query(30, ge=7, le=365),
    accuracy_threshold: float = Query(60.0, ge=0, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_supervisor),
) -> Dict[str, Any]:
    """Analyze KB gaps based on low-accuracy tickets."""
    detector = GapDetector(db)
    result = await detector.analyze_kb_gaps(days, accuracy_threshold)
    await log_action(db, "knowledge.gaps_analyzed", "system", "", user_id=current_user.id)
    return result


@router.get("/gaps/open")
async def get_open_gaps(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    """Get all open KB gaps."""
    detector = GapDetector(db)
    return await detector.get_open_gaps(limit)


@router.get("/gaps/{gap_id}")
async def get_gap_details(
    gap_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Get detailed information about a KB gap."""
    detector = GapDetector(db)
    gap = await detector.get_gap_details(gap_id)
    if not gap:
        raise HTTPException(status_code=404, detail="Gap not found")
    return gap


@router.post("/gaps/{gap_id}/in-progress")
async def mark_gap_in_progress(
    gap_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_supervisor),
) -> Dict[str, str]:
    """Mark a KB gap as being worked on."""
    detector = GapDetector(db)
    success = await detector.mark_gap_in_progress(gap_id)
    if not success:
        raise HTTPException(status_code=404, detail="Gap not found")
    await log_action(db, "knowledge.gap_in_progress", "gap", str(gap_id), user_id=current_user.id)
    return {"status": "in_progress"}


@router.post("/gaps/{gap_id}/resolved")
async def mark_gap_resolved(
    gap_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_supervisor),
) -> Dict[str, str]:
    """Mark a KB gap as resolved."""
    detector = GapDetector(db)
    success = await detector.mark_gap_resolved(gap_id)
    if not success:
        raise HTTPException(status_code=404, detail="Gap not found")
    await log_action(db, "knowledge.gap_resolved", "gap", str(gap_id), user_id=current_user.id)
    return {"status": "resolved"}
