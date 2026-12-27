# Customer Intelligence Suite (NexaAI)

A support-operations platform that brings tickets, live chat, voice calls, a knowledge base, SLA tracking, compliance checks and analytics into one workspace. AI features (reply drafting, summaries, coaching, search, call transcription) run through a pluggable model layer, so you can use a hosted provider or a local model.

## Repository layout

```
CIS/
└── code/
    ├── backend/         FastAPI API, Celery tasks, Alembic migrations, embeddable chat widget
    └── frontend/        Next.js dashboard (agents, supervisors, admins)
```

## Features

- **Tickets and customers**: ticket lifecycle, routing, customer profiles, repeat-issue detection
- **Live chat and widget**: embeddable JavaScript widget plus WebSocket chat
- **Voice calls**: Twilio calling in the browser, recording upload, transcription
- **Agent copilot**: suggested replies and ticket summaries
- **Knowledge base**: articles, knowledge-gap detection, semantic search
- **SLA and alerts**: SLA timers, breach alerts, churn-risk detection
- **Compliance and PII**: PII detection and redaction, compliance review
- **Analytics and reports**: dashboards, agent leaderboard, coaching insights, generated reports
- **Multi-model AI**: OpenAI, Anthropic, Groq and Ollama with failover, managed from Settings
- **Roles**: admin, supervisor, agent, viewer

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Python, FastAPI, SQLAlchemy 2 (async), Alembic, Celery |
| Data | PostgreSQL 16, Redis 7 |
| Frontend | Next.js 16, React 19, Tailwind CSS 4, TanStack Query, Zustand, Recharts |
| Voice | Twilio Voice SDK |

## Prerequisites

- Python 3.11 (recommended)
- Node.js 20 or newer and npm
- PostgreSQL 16 and Redis 7, or Docker to run both

## Setup

### 1. Database and Redis

The quickest route is Docker:

```bash
cd code/backend
docker compose up -d        # PostgreSQL on 5432, Redis on 6379
```

Without Docker, create the database yourself (the script prints the SQL):

```bash
python -m scripts.setup_db
```

### 2. Backend

```bash
cd code/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then edit it, see "Environment variables"
```

Create the schema. In development (`DEBUG=true`) the API creates missing tables when it starts. To use migrations instead, run:

```bash
alembic upgrade head
```

Load sample data (optional):

```bash
python -m scripts.seed_data
python -m scripts.seed_knowledge_gaps      # optional, knowledge-base gaps
python scripts/seed_ollama_models.py --ollama-url http://localhost:11434   # optional, registers local models
```

Start the API:

```bash
uvicorn app.main:app --reload --port 8000
```

- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health
- Embeddable widget script: http://localhost:8000/widget/v1.js

Start the background worker in a second terminal (needed for scheduled and async jobs):

```bash
celery -A app.tasks.celery_app worker --loglevel=info
```

### 3. Frontend

```bash
cd code/frontend
npm install
cp .env.example .env.local
npm run dev                 # http://localhost:3000
```

## Environment variables

Examples with every variable are in [`code/backend/.env.example`](code/backend/.env.example) and [`code/frontend/.env.example`](code/frontend/.env.example). The ones you must set:

| Variable | Where | Purpose |
| --- | --- | --- |
| `SECRET_KEY`, `JWT_SECRET_KEY` | backend | Signing keys. Use long random strings. |
| `DATABASE_URL`, `DATABASE_URL_SYNC` | backend | Async and sync PostgreSQL URLs |
| `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND` | backend | Cache and task queue |
| `ALLOWED_ORIGINS` | backend | Comma-separated frontend origins |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY` | backend | Optional hosted AI providers |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | backend | Optional local models |
| `TWILIO_*` | backend | Voice calling (mock values are used when unset) |
| `NEXT_PUBLIC_API_URL` | frontend | Backend URL including `/api/v1` |

Never commit a real `.env`. It is already ignored.

## Tests

```bash
cd code/backend
pytest
```

## Sample accounts

`scripts/seed_data.py` creates demo users with roles admin, supervisor, agent and viewer. The emails and passwords are in that file. They are for local demos only; delete or change them before any shared deployment.

## Using the widget

```html
<script
  src="http://localhost:8000/widget/v1.js"
  data-company-key="YOUR_COMPANY_KEY"
  data-slug="your-company-slug"
  data-theme="#5b4fff"
  data-position="bottom-right"
></script>
```

Integrations are managed from the Integrations page in the dashboard.

## Production notes

- Set `APP_ENV=production` and `DEBUG=false`, and manage the schema with `alembic upgrade head`.
- Replace every default secret and database password.
- Restrict `ALLOWED_ORIGINS` to your real frontend URL.
- Run behind HTTPS; the browser calling feature needs a secure origin.
