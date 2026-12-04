# MovieMate

**MovieMate** is a full-stack personal movie and TV show collection tracker built with **FastAPI**, **SQLite**, **React**, and **Tailwind CSS**. It helps users catalog films and series across streaming platforms, track episode-by-episode progress, write ratings and AI-assisted reviews, filter and sort their library, visualize weekly watch time, and receive personalized recommendations.

## Features

### Core Collection & Tracking
- **Full CRUD Library:** Add, edit, rate (1–5 stars), review, and delete movies and TV shows (`watching`, `completed`, `wishlist`).
- **One-Click TV Progress:** Increment (`+1 Ep`) or adjust episode counts with visual progress bars, automatic completion status transition, and automatic `watch_logs` recording.
- **Multi-Facet Filtering & Sorting:** Debounced search by title/director, filter by `status`, `platform`, `genre`, and `media_type`, and sort by `updated_at`, `rating`, or `title`.
- **TMDB Quick-Fill:** Search The Movie Database (TMDB v3) to auto-populate title, director/creator, genre, episode count, and poster URL, with a graceful manual-entry fallback when no API key is configured.

### Analytics & AI
- **Weekly Watch-Time Chart:** Responsive 6-week bar chart (Recharts) and platform distribution breakdown derived from `watch_logs`.
- **Completion Estimates:** Estimates days to finish currently `watching` TV shows based on your 28-day episode pace (minimum floor of `2.0` eps/week).
- **AI Recommendations:** Generates 3 personalized movie/TV picks grounded in your top-rated/completed history, with one-click `+ Add to Wishlist`.
- **AI Review Drafts:** Expands rough bullet notes and star rating into a polished 2–3 sentence review.
- **Zero-Crash Fallbacks:** All TMDB and AI endpoints return deterministic local fallback responses (`source: "fallback"`) when API keys are omitted or rate-limited.

## Tech Stack

- **Backend:** Python 3.11+, FastAPI, SQLAlchemy 2.x, SQLite, Pydantic v2, httpx, pytest
- **Frontend:** React 18, Vite 5, React Router v6, Tailwind CSS v3, Recharts, Lucide React

## Setup Instructions

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python3 seed.py
uvicorn app.main:app --reload --port 8000
```

Run backend tests:

```bash
cd backend
source .venv/bin/activate
pytest -v
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Vite proxies `/api/*` requests to `http://localhost:8000` (override with `VITE_API_TARGET` if running the backend on another port).

## Environment Variables (`backend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./moviemate.db` | SQLAlchemy database connection URL |
| `TMDB_API_KEY` | *(empty)* | TMDB v3 API key for metadata autofill; falls back to manual entry if empty |
| `LLM_API_KEY` | *(empty)* | API key for the configured LLM provider; falls back to local catalog/formatter if empty |
| `LLM_PROVIDER` | `nvidia` | LLM provider: `nvidia`, `gemini`, `openai`, or `groq` |
| `LLM_MODEL` | *(provider default)* | Optional model override (defaults: `nvidia/nemotron-3.5-lightning-30b-a3b`, `gemini-2.5-flash`, `gpt-4o-mini`, `llama-3.1-8b-instant`) |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed CORS origins |
