# Codebase Map

This file documents the full folder layout and ownership so the application is easier to maintain.

## Root
- `apps/`: deployable services
- `services/`: supporting platform services (ML)
- `docs/`: documentation and runbooks
- `azure/`: infrastructure templates and deployment scripts

## apps/api
- `src/config/`: DB, Redis, logger config
- `src/middleware/`: auth, rate-limit, error handlers
- `src/models/`: Mongoose models
- `src/routes/`: REST API routes
- `src/services/`: core business logic (RAG, search, processing, automation)
- `src/utils/`: utility helpers

## apps/web
- `src/app/`: Next.js app router pages
- `src/components/`: UI and domain components
- `src/lib/`: helper functions

## services/ml
- `app.py`: FastAPI app
- `pipeline.py`: training/search orchestration
- `trainer.py`: embeddings + FAISS lifecycle
- `extractors.py`: multi-format content extraction
- `scheduler.py`: maintenance jobs
- `config.py`: environment-backed settings

## docs
- `GETTING_STARTED.md`: initial setup
- `DEPLOYMENT.md`: deployment notes
- `TROUBLESHOOTING.md`: common issues
- `PRODUCTION_READY.md`: production runbook
- `CODEBASE_MAP.md`: this file

## Recommended Documentation Policy
- Keep architecture and operational docs under `docs/`
- Keep changelogs and release notes under `docs/releases/` (create when needed)
- Avoid storing active operational docs in mixed root locations
