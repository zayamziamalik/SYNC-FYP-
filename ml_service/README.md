# Sync ML Service (FastAPI)

The ML service provides prediction APIs used by Django matching flows.

## What it does

- Predicts influencer niche/popularity distributions from profile-style inputs.
- Predicts business requirement distributions from business brief + budget.
- Returns normalized probability data for backend ranking and explainability fields.

## Stack

- FastAPI
- Pydantic / pydantic-settings
- Groq API client
- Uvicorn

## Local run

```bash
cd ml_service
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

Default URL: `http://127.0.0.1:8001`

## Environment

Create `ml_service/.env`:

```env
GROQ_API_KEY=your_key
GROQ_MODEL=llama-3.2-3b-preview
PORT=8001
```

Common settings also include `MAX_TOKENS`, `TEMPERATURE`, `LOG_LEVEL`, and CORS origins.

## API summary

- `GET /health`
- `POST /api/v1/predict/influencer`
- `POST /api/v1/predict/business`

OpenAPI docs:

- `/docs`
- `/redoc`

## Integration with backend

Backend uses `ML_SERVICE_URL` and calls this service from `backend/core/services/ml_client.py`.

If this service is unavailable, backend may fall back to safe/default behavior depending on endpoint and code path.
