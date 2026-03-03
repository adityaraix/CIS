"""
Call management and voice intelligence endpoints.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.config import settings
from app.models.call import Call, CallStatus
from app.models.user import User
from app.schemas.call import CallCreate, CallResponse, CallListResponse
from app.schemas.audit import CallAuditScoreResponse
from app.middleware.auth import get_current_user, require_agent, require_supervisor
from app.utils.ticket_utils import generate_call_reference
from app.utils.audit_logger import log_action

import os
import aiofiles

router = APIRouter(prefix="/calls", tags=["Calls"])


@router.post("/", response_model=CallResponse, status_code=201)
async def create_call(
    payload: CallCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Register a new call record."""
    call = Call(
        call_reference=generate_call_reference(),
        call_type=payload.call_type,
        customer_id=payload.customer_id,
        agent_id=payload.agent_id,
        duration_seconds=payload.duration_seconds,
        call_started_at=payload.call_started_at,
        call_ended_at=payload.call_ended_at,
    )
    db.add(call)
    await db.flush()

    await log_action(db, "call.created", "call", str(call.id), user_id=current_user.id)
    return call


@router.post("/{call_id}/upload-audio")
async def upload_audio(
    call_id: UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Upload audio file for a call."""
    call = await db.get(Call, call_id)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")

    # Validate file size
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    # Save file
    upload_dir = os.path.join(settings.UPLOAD_DIR, "calls")
    os.makedirs(upload_dir, exist_ok=True)

    file_ext = os.path.splitext(file.filename or "audio.wav")[1]
    file_path = os.path.join(upload_dir, f"{call_id}{file_ext}")

    async with aiofiles.open(file_path, "wb") as f:
        content = await file.read()
        if len(content) > max_bytes:
            raise HTTPException(status_code=413, detail=f"File too large. Max {settings.MAX_UPLOAD_SIZE_MB}MB")
        await f.write(content)

    call.audio_file_path = file_path
    await db.flush()

    return {"message": "Audio uploaded", "path": file_path}


@router.post("/{call_id}/transcribe")
async def transcribe_call(
    call_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Transcribe a call's audio file."""
    call = await db.get(Call, call_id)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    if not call.audio_file_path:
        raise HTTPException(status_code=400, detail="No audio file uploaded")

    from app.services.voice.transcription import TranscriptionService
    service = TranscriptionService(db)
    result = await service.transcribe_call(call_id, call.audio_file_path)

    await log_action(db, "call.transcribed", "call", str(call_id), user_id=current_user.id)
    return result


@router.post("/{call_id}/audit", response_model=CallAuditScoreResponse)
async def audit_call(
    call_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Run quality audit on a transcribed call."""
    from app.services.voice.call_auditor import CallAuditor
    auditor = CallAuditor(db)
    score = await auditor.audit_call(call_id)

    await log_action(db, "call.audited", "call", str(call_id), user_id=current_user.id)
    return score


@router.post("/{call_id}/analyze-sentiment")
async def analyze_call_sentiment(
    call_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_agent),
):
    """Analyze sentiment of a call."""
    from app.services.voice.call_auditor import CallAuditor
    auditor = CallAuditor(db)
    analysis = await auditor.analyze_call_sentiment(call_id)
    return {
        "overall_sentiment": analysis.overall_sentiment.value,
        "overall_score": analysis.overall_score,
        "escalation_likelihood": analysis.escalation_likelihood,
        "agent_empathy_score": analysis.agent_empathy_score,
    }


@router.post("/{call_id}/summary")
async def generate_summary(
    call_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate AI summary of a call."""
    from app.services.voice.call_auditor import CallAuditor
    auditor = CallAuditor(db)
    summary = await auditor.generate_call_summary(call_id)
    return {"call_id": str(call_id), "summary": summary}


@router.get("/", response_model=CallListResponse)
async def list_calls(
    agent_id: Optional[UUID] = None,
    status: Optional[CallStatus] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List calls with filters."""
    stmt = select(Call)
    if agent_id:
        stmt = stmt.where(Call.agent_id == agent_id)
    if status:
        stmt = stmt.where(Call.status == status)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar() or 0

    offset = (page - 1) * page_size
    stmt = stmt.order_by(Call.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(stmt)

    return CallListResponse(
        items=result.scalars().all(),
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{call_id}", response_model=CallResponse)
async def get_call(
    call_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get call by ID."""
    call = await db.get(Call, call_id)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    return call
