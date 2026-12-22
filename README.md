# Sync Development

Sync is a multi-service platform that connects businesses with influencers, supports AI-assisted creator matching, collaboration negotiation, escrow-style demo payments, credit-based identity reveals, and a separate site-admin portal for operational control.

## Monorepo structure

| Path | Purpose |
| --- | --- |
| `backend/` | Django REST API, auth, matching orchestration, collaborations, credits, payouts, site-admin APIs |
| `frontend/syncfrontend/` | React + Vite web app for business, influencer, and site-admin dashboards |
| `ml_service/` | FastAPI service for LLM-based prediction of niches/popularity vectors |
| `CALCULATIONS.md` | Scoring and formula reference for matching and pricing logic |
| `run_all.ps1` | Windows helper script to boot all local services |

## Current feature set

- Role-based users (`BUSINESS`, `INFLUENCER`) with JWT auth.
- Influencer onboarding and Instagram data integration.
- Business "Find Creators" flow with ML-assisted ranking and optional audience geography filters.
- Collaboration lifecycle:
  - request -> negotiation -> accept/decline
  - demo payment hold (escrow)
  - both sides mark collaboration complete
  - site admin releases payout.
- Platform fee model (10% default) with net payout tracking.
- Credit system:
  - buy credits (demo purchase)
  - spend credits on identity reveal
  - spend credits on creator search
  - credit transaction history.
- Identity reveal behavior:
  - collaboration-level reveal (stored per viewer/collab)
  - business pre-collaboration reveal for matched influencers.
- Site admin portal:
  - env-credential login
  - manage users (edit/delete)
  - payment table with release action
  - payment summary cards and date/completion filters.

## Architecture

Frontend (`:3000`) calls Django (`:8000`), and Django calls the ML service (`:8001`) for prediction endpoints.

```text
React SPA -> Django REST API -> MySQL
                        |
                        -> FastAPI ML service -> Groq API
```

Redis/Celery is optional for async processing in non-eager mode.

## Local setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- MySQL
- Redis (optional in eager mode)

### 1) Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### 2) ML service

```bash
cd ml_service
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

### 3) Frontend

```bash
cd frontend/syncfrontend
npm install
npm run dev -- --port 3000
```

### Optional: run all on Windows

```powershell
.\run_all.ps1
```

## Environment variables

Important env values are currently loaded by backend from repo root `.env` and `backend/.env`.

Core variables used in this repo:

- `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `REDIS_URL`, `CELERY_TASK_ALWAYS_EAGER`
- `ML_SERVICE_URL`
- `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `INSTAGRAM_REDIRECT_URI`
- `ENCRYPTION_KEY`
- `SITE_ADMIN_USERNAME`, `SITE_ADMIN_PASSWORD`
- Frontend: `VITE_API_BASE_URL`
- ML service: `GROQ_API_KEY`, `GROQ_MODEL`

## API prefixes

Configured in `backend/sync_backend/urls.py`:

- `/auth/`
- `/influencers/`
- `/businesses/`
- `/site-admin/`

## Read next

- `backend/README.md`
- `frontend/syncfrontend/README.md`
- `ml_service/README.md`
