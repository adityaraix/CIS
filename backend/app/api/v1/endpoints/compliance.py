"""
Compliance monitoring endpoints.
"""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.models.user import User
from app.models.compliance import ComplianceFlag, ComplianceSeverity
from app.schemas.compliance import ComplianceFlagResponse, ComplianceFlagResolve, ComplianceReportResponse
from app.middleware.auth import get_current_user, require_supervisor
from app.utils.audit_logger import log_action

router = APIRouter(prefix="/compliance", tags=["Compliance"])


@router.get("/flags", response_model=List[ComplianceFlagResponse])
async def list_flags(
    severity: Optional[ComplianceSeverity] = None,
    unresolved_only: bool = Query(True),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_supervisor),
):
    """List compliance flags with filters."""
    stmt = select(ComplianceFlag)
    if severity:
        stmt = stmt.where(ComplianceFlag.severity == severity)
    if unresolved_only:
        stmt = stmt.where(ComplianceFlag.is_resolved == False)
    stmt = stmt.order_by(ComplianceFlag.created_at.desc()).limit(limit)

    result = await db.execute(stmt)
    return result.scalars().all()


@router.patch("/flags/{flag_id}/resolve", response_model=ComplianceFlagResponse)
async def resolve_flag(
    flag_id: UUID,
    payload: ComplianceFlagResolve,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_supervisor),
):
    """Resolve a compliance flag."""
    flag = await db.get(ComplianceFlag, flag_id)
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found")

    flag.is_resolved = True
    flag.resolved_by = current_user.id
    flag.resolution_notes = payload.resolution_notes
    await db.flush()

    await log_action(db, "compliance.resolved", "compliance_flag", str(flag_id), user_id=current_user.id)
    return flag


@router.get("/report", response_model=ComplianceReportResponse)
async def get_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_supervisor),
):
    """Get compliance report with aggregated stats."""
    # Total flags
    total = await db.execute(select(func.count(ComplianceFlag.id)))

    # By severity
    severity_counts = await db.execute(
        select(ComplianceFlag.severity, func.count(ComplianceFlag.id))
        .group_by(ComplianceFlag.severity)
    )

    # By type
    type_counts = await db.execute(
        select(ComplianceFlag.flag_type, func.count(ComplianceFlag.id))
        .group_by(ComplianceFlag.flag_type)
    )

    # Unresolved
    unresolved = await db.execute(
        select(func.count(ComplianceFlag.id))
        .where(ComplianceFlag.is_resolved == False)
    )

    # Recent flags
    recent = await db.execute(
        select(ComplianceFlag)
        .order_by(ComplianceFlag.created_at.desc())
        .limit(20)
    )

    return ComplianceReportResponse(
        total_flags=total.scalar() or 0,
        by_severity={row[0].value: row[1] for row in severity_counts.all()},
        by_type={row[0].value: row[1] for row in type_counts.all()},
        unresolved_count=unresolved.scalar() or 0,
        flags=recent.scalars().all(),
    )
