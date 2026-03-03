"""
Central API v1 router — aggregates all endpoint routers.
"""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth, users, tickets, calls, copilot, coaching, dashboard, search, compliance, customers,
    sla, alerts, reports, knowledge
)
from app.api.v1.endpoints.admin import settings

api_router = APIRouter()

# Existing routers
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(customers.router)
api_router.include_router(tickets.router)
api_router.include_router(calls.router)
api_router.include_router(copilot.router)
api_router.include_router(coaching.router)
api_router.include_router(dashboard.router)
api_router.include_router(search.router)
api_router.include_router(compliance.router)

# New feature routers (Feature 1-7)
api_router.include_router(sla.router)  # Feature 3: SLA Breach Prediction
api_router.include_router(alerts.router)  # Features 2 & 4: Churn Alerts & Pattern Detection
api_router.include_router(reports.router)  # Feature 6: Quality Reports
api_router.include_router(knowledge.router)  # Feature 7: Knowledge Gap Detector
# Feature 1 (Smart Routing) endpoints added to tickets.router
# Feature 5 (Team Comparison) endpoints added to dashboard.router

# Admin routers
api_router.include_router(settings.router)  # AI Model & Platform Settings
