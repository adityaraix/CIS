"""
Database seed script — populates dev database with sample data.
Run: python -m scripts.seed_data
"""

import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import async_session_factory, init_db
from app.core.security import hash_password
from app.models.user import User, Team, UserRole, AgentTier
from app.models.customer import Customer
from app.models.ticket import Ticket, TicketMessage, TicketChannel, TicketStatus, TicketPriority
from app.models.knowledge_base import KnowledgeBaseArticle
from app.utils.ticket_utils import generate_ticket_number


async def seed():
    """Seed the database with sample data."""
    await init_db()

    async with async_session_factory() as db:
        # ---- Teams ----
        team1 = Team(name="Tier 1 Support", description="Front-line support team")
        team2 = Team(name="Technical Support", description="Technical escalation team")
        team3 = Team(name="Complaints & Retention", description="Handles complaints and retention")
        db.add_all([team1, team2, team3])
        await db.flush()

        # ---- Users ----
        admin = User(
            email="admin@support.com",
            hashed_password=hash_password("admin123"),
            full_name="Sarah Admin",
            role=UserRole.ADMIN,
        )
        supervisor = User(
            email="supervisor@support.com",
            hashed_password=hash_password("super123"),
            full_name="Mike Supervisor",
            role=UserRole.SUPERVISOR,
            team_id=team1.id,
        )
        agent1 = User(
            email="agent1@support.com",
            hashed_password=hash_password("agent123"),
            full_name="Alice Agent",
            role=UserRole.AGENT,
            agent_tier=AgentTier.L1,
            team_id=team1.id,
        )
        agent2 = User(
            email="agent2@support.com",
            hashed_password=hash_password("agent123"),
            full_name="Bob Agent",
            role=UserRole.AGENT,
            agent_tier=AgentTier.L2,
            team_id=team2.id,
        )
        agent3 = User(
            email="agent3@support.com",
            hashed_password=hash_password("agent123"),
            full_name="Carol Agent",
            role=UserRole.AGENT,
            agent_tier=AgentTier.COMPLAINTS,
            team_id=team3.id,
        )
        viewer = User(
            email="viewer@support.com",
            hashed_password=hash_password("viewer123"),
            full_name="Dave Viewer",
            role=UserRole.VIEWER,
        )
        db.add_all([admin, supervisor, agent1, agent2, agent3, viewer])
        await db.flush()

        # ---- Customers ----
        customers = [
            Customer(email="john@example.com", full_name="John Smith", phone="+1-555-0101", company="Acme Corp", account_tier="premium", is_high_value=True, lifetime_value=15000),
            Customer(email="jane@example.com", full_name="Jane Doe", phone="+1-555-0102", company="TechStart", account_tier="standard", lifetime_value=2500),
            Customer(email="bob@example.com", full_name="Bob Wilson", phone="+1-555-0103", account_tier="enterprise", is_high_value=True, lifetime_value=50000),
            Customer(email="alice@example.com", full_name="Alice Brown", phone="+1-555-0104", company="StartupXYZ", account_tier="standard", lifetime_value=800),
            Customer(email="charlie@example.com", full_name="Charlie Davis", phone="+1-555-0105", company="BigCo", account_tier="premium", lifetime_value=8000),
        ]
        db.add_all(customers)
        await db.flush()

        # ---- Tickets with Messages ----
        ticket1 = Ticket(
            ticket_number=generate_ticket_number(),
            subject="Cannot access my account after password reset",
            description="I reset my password but still cannot log in. Getting 'invalid credentials' error.",
            channel=TicketChannel.EMAIL,
            status=TicketStatus.IN_PROGRESS,
            priority=TicketPriority.HIGH,
            customer_id=customers[0].id,
            agent_id=agent1.id,
        )
        db.add(ticket1)
        await db.flush()

        # Add conversation messages
        msgs1 = [
            TicketMessage(ticket_id=ticket1.id, sender_type="customer", content="Hi, I've been trying to log into my account for the past 2 hours. I reset my password using the forgot password link but it still says invalid credentials. This is very frustrating as I have urgent work to complete. My email is john@example.com and my account number is ACC-2024-1234."),
            TicketMessage(ticket_id=ticket1.id, sender_type="agent", content="Hello John, thank you for reaching out. I understand how frustrating this must be, especially when you have urgent work. Let me look into your account right away. I can see your account ACC-2024-1234. It appears the password reset may not have fully propagated. Let me manually reset it for you."),
            TicketMessage(ticket_id=ticket1.id, sender_type="customer", content="I've already tried resetting it 3 times! This is the third time I'm contacting support about login issues this month. Your system is clearly broken."),
            TicketMessage(ticket_id=ticket1.id, sender_type="agent", content="I sincerely apologize for the repeated inconvenience. I can see from your account history that you've had previous login issues. I've escalated this to our technical team to investigate the root cause. In the meantime, I've generated a temporary access link that will be valid for 24 hours. You should receive it at john@example.com within the next 5 minutes. Is there anything else I can help with?"),
        ]
        db.add_all(msgs1)

        ticket2 = Ticket(
            ticket_number=generate_ticket_number(),
            subject="Requesting refund for subscription charge",
            description="I was charged for a subscription I cancelled last month.",
            channel=TicketChannel.CHAT,
            status=TicketStatus.OPEN,
            priority=TicketPriority.MEDIUM,
            customer_id=customers[1].id,
            agent_id=agent1.id,
        )
        db.add(ticket2)
        await db.flush()

        msgs2 = [
            TicketMessage(ticket_id=ticket2.id, sender_type="customer", content="I cancelled my premium subscription on January 5th but I was still charged $49.99 on February 1st. I want a full refund immediately."),
            TicketMessage(ticket_id=ticket2.id, sender_type="agent", content="Hi, I can process your refund. Let me check your account."),
            TicketMessage(ticket_id=ticket2.id, sender_type="agent", content="I see the charge. I'll issue a refund of $49.99 to your card ending in 4242. You should see it in 3-5 business days."),
        ]
        db.add_all(msgs2)

        ticket3 = Ticket(
            ticket_number=generate_ticket_number(),
            subject="API rate limiting is too aggressive",
            description="Our application is hitting rate limits even though we're on the enterprise plan.",
            channel=TicketChannel.EMAIL,
            status=TicketStatus.ESCALATED,
            priority=TicketPriority.CRITICAL,
            customer_id=customers[2].id,
            agent_id=agent2.id,
        )
        db.add(ticket3)
        await db.flush()

        msgs3 = [
            TicketMessage(ticket_id=ticket3.id, sender_type="customer", content="We're on the enterprise plan with a 10,000 requests/minute limit, but we're getting 429 errors at around 5,000 requests/minute. This is causing production outages for us. Our API key is sk-ent-ABC123XYZ and we need this resolved ASAP."),
            TicketMessage(ticket_id=ticket3.id, sender_type="agent", content="Thank you for reporting this. I can see that your enterprise account should indeed have a 10,000 RPM limit. Let me check the rate limiter configuration for your API key. I notice there might be a misconfiguration on our side. I'm escalating this to our infrastructure team with a P1 priority."),
        ]
        db.add_all(msgs3)

        # ---- Knowledge Base Articles ----
        kb_articles = [
            KnowledgeBaseArticle(
                title="Password Reset Troubleshooting",
                content="If a customer cannot log in after password reset: 1) Verify the email address matches the account. 2) Check if the reset link has expired (valid for 1 hour). 3) Clear browser cache and cookies. 4) Try incognito mode. 5) If issue persists, generate a temporary access link from the admin panel.",
                category="Authentication",
                tags=["password", "login", "reset", "authentication"],
            ),
            KnowledgeBaseArticle(
                title="Refund Policy",
                content="Refunds are processed within 3-5 business days. Full refunds are available within 30 days of charge. Prorated refunds after 30 days. Enterprise accounts require manager approval for refunds over $500. Always verify the charge date and cancellation date before processing.",
                category="Billing",
                tags=["refund", "billing", "subscription", "cancellation"],
            ),
            KnowledgeBaseArticle(
                title="API Rate Limiting Guide",
                content="Rate limits by plan: Free (100 RPM), Standard (1,000 RPM), Premium (5,000 RPM), Enterprise (10,000 RPM). If a customer reports hitting limits below their tier, check: 1) Account tier configuration. 2) API key association. 3) Rate limiter cache sync. Escalate to infrastructure if config looks correct.",
                category="Technical",
                tags=["api", "rate-limit", "429", "technical"],
            ),
            KnowledgeBaseArticle(
                title="Escalation Procedures",
                content="Escalate to supervisor when: 1) Customer requests to speak with manager. 2) Issue unresolved after 3 contacts. 3) Potential legal or compliance risk. 4) High-value customer (enterprise/premium) with critical issue. 5) Data breach or security incident. Always document escalation reason.",
                category="Process",
                tags=["escalation", "supervisor", "process"],
            ),
            KnowledgeBaseArticle(
                title="De-escalation Techniques",
                content="When dealing with frustrated customers: 1) Acknowledge their frustration explicitly. 2) Apologize for the inconvenience. 3) Focus on the solution, not the problem. 4) Offer concrete next steps with timelines. 5) Follow up proactively. Never argue or become defensive.",
                category="Soft Skills",
                tags=["deescalation", "empathy", "frustrated", "complaint"],
            ),
        ]
        db.add_all(kb_articles)

        await db.commit()
        print("Database seeded successfully!")
        print(f"  - Teams: 3")
        print(f"  - Users: 6 (admin, supervisor, 3 agents, viewer)")
        print(f"  - Customers: 5")
        print(f"  - Tickets: 3 (with messages)")
        print(f"  - KB Articles: 5")
        print(f"\nLogin credentials:")
        print(f"  Admin: admin@support.com / admin123")
        print(f"  Supervisor: supervisor@support.com / super123")
        print(f"  Agent: agent1@support.com / agent123")


if __name__ == "__main__":
    asyncio.run(seed())
