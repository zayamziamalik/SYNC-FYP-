# Sync Backend (Django REST)

This service is the source of truth for users, businesses, influencers, matching, collaborations, credits, payments, and site-admin operations.

## Stack

- Django + Django REST Framework
- MySQL
- JWT auth via `djangorestframework-simplejwt`
- Optional Celery + Redis
- HTTP integration with `ml_service` (FastAPI)

## Apps

- `accounts`: custom user model, auth, profile, credit transactions/history.
- `influencers`: influencer profile, Instagram integration, collaboration actions.
- `businesses`: business profile, matching, collaboration/payment/identity reveal logic.
- `site_admin`: dedicated env-credential auth and admin APIs.
- `core`: shared API response helpers and service clients.

## Key models added in current project state

- `accounts.CustomUser.credit_balance`
- `accounts.CreditTransaction` (`PURCHASE`, `REVEAL`, `SEARCH`)
- `businesses.CollaborationRequest`
  - status + negotiation fields
  - `business_marked_complete`
  - `influencer_marked_complete`
  - `completed_at`
- `businesses.CollaborationPayment`
  - `status` (`HELD`, `RELEASED`)
  - `platform_fee_rate`
  - `platform_fee_amount`
  - `influencer_payout_amount`
  - `released_at`
  - `released_by_admin`
- `businesses.CollaborationIdentityReveal`
- `businesses.BusinessInfluencerIdentityReveal`

## URL map

Defined in `sync_backend/urls.py`:

- `/auth/` -> `accounts.urls`
- `/influencers/` -> `influencers.urls`
- `/businesses/` -> `businesses.urls`
- `/site-admin/` -> `site_admin.urls`

## Important endpoints

### Accounts

- `GET /auth/credits/history/`

### Businesses

- `POST /businesses/match/`
- `GET/POST /businesses/collaborations/`
- `PATCH /businesses/collaborations/{id}/respond/`
- `POST /businesses/collaborations/{id}/pay-demo/`
- `POST /businesses/collaborations/{id}/mark-complete/`
- `POST /businesses/collaborations/{id}/reveal-identity/`
- `POST /businesses/influencers/{influencer_id}/reveal-identity/`
- `POST /businesses/credits/purchase/`
- `GET /businesses/payments/history/`

### Influencers

- `GET /influencers/collaborations/`
- `PATCH /influencers/collaborations/{id}/respond/`
- `POST /influencers/collaborations/{id}/reveal-identity/`
- `POST /influencers/collaborations/{id}/mark-complete/`
- `POST /influencers/credits/purchase/`

### Site admin

- `POST /site-admin/auth/login/`
- `GET /site-admin/overview/`
- `GET /site-admin/users/`
- `PATCH/DELETE /site-admin/users/{id}/`
- `GET /site-admin/payments/`
- `POST /site-admin/payments/{payment_id}/release/`
- `GET /site-admin/collaborations/`

## Site admin auth behavior

- Uses env credentials (`SITE_ADMIN_USERNAME`, `SITE_ADMIN_PASSWORD`) only.
- Uses separate JWT token type (`site_admin`) and bypasses SimpleJWT auth class on site-admin views.
- If site-admin token is invalid, frontend redirects to `/admin/login`.

## Environment variables

Backend currently loads `.env` from:

1. repo root (`sync_development/.env`)
2. `backend/.env` (overrides root if present)

Important values:

- `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `REDIS_URL`, `CELERY_TASK_ALWAYS_EAGER`
- `ML_SERVICE_URL`
- `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `INSTAGRAM_REDIRECT_URI`
- `ENCRYPTION_KEY`
- `SITE_ADMIN_USERNAME`, `SITE_ADMIN_PASSWORD`

## Run locally

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Optional worker mode:

```bash
celery -A sync_backend worker -l info
```

## Notes

- Date filtering for site-admin payments supports client timezone offset to avoid UTC/local date mismatches.
- Collaboration completion filters in site-admin payments are based on collaboration completion state (not just payment status).
