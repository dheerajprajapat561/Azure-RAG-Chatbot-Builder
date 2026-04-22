# Production Readiness Guide

This guide finalizes the application for real-world deployment with:
- No mandatory Azure OpenAI key
- Local GPU-capable model training
- Production build/test verification commands
- Clear operations checklist

## 1) Runtime Modes

### Mode A: No Azure OpenAI key (supported)
- LLM: Groq (`GROQ_API_KEY` required)
- Retrieval: Keyword + hybrid fallback using Mongo/Azure Search
- Embeddings for ML service: local `sentence-transformers` model
- Result: fully functional chatbot pipeline without Azure OpenAI credentials

### Mode B: Azure enhanced (optional)
- Adds Azure OpenAI chat/embedding paths when credentials are present
- The app auto-detects valid Azure OpenAI credentials and switches on those features

## 2) Required Environment Variables

Minimum required for full local/production functionality:
- `MONGODB_URI`
- `REDIS_URL`
- `GROQ_API_KEY`
- `AZURE_STORAGE_CONNECTION_STRING`
- `AZURE_STORAGE_CONTAINER_NAME`
- `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT`
- `AZURE_DOCUMENT_INTELLIGENCE_KEY`
- `ML_SERVICE_URL`

Optional Azure OpenAI:
- `AZURE_OPENAI_ENDPOINT`
- `AZURE_OPENAI_API_KEY`
- `AZURE_OPENAI_DEPLOYMENT_NAME`
- `AZURE_OPENAI_EMBEDDING_DEPLOYMENT`

## 3) GPU Training (Laptop)

The ML service now supports device auto-detection:
- `EMBEDDING_DEVICE=auto` (default)
- `USE_GPU=true` (default)

### Recommended local setup
1. Install NVIDIA driver and CUDA-compatible PyTorch build.
2. Start ML service and check health endpoint:
   - `GET /health`
   - confirm runtime reports `"device": "cuda"`

If no GPU is available or CUDA is not detected, it automatically falls back to CPU.

## 4) Production Build and Validation

Run from repository root:

```powershell
npm install
npm run build
npm run test
```

Targeted checks:

```powershell
cd apps/api
npx tsc --noEmit
npm run build

cd ../web
npm run build
```

ML service check:

```powershell
cd services/ml
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port 8100
```

## 5) Production Checklist

- [ ] API builds successfully
- [ ] Web builds successfully
- [ ] ML service `/health` returns `status=ok`
- [ ] Upload works for supported file types
- [ ] Document reaches `ready` state
- [ ] Chat returns grounded response with sources
- [ ] Retrain endpoint works
- [ ] Queue stats and scheduler endpoints respond
- [ ] Socket events visible in dashboard updates
- [ ] Redis + Mongo persistence verified after restart

## 6) Accuracy Target Guidance

A hard guarantee of 99% answer accuracy is not realistic for open-domain RAG. Instead, track measurable quality metrics:
- Retrieval hit@k
- Citation precision
- Hallucination rate
- Task success rate on a fixed evaluation set

Recommended practical target:
- >=95% retrieval hit@5 on your curated domain test set
- <=3% unsupported factual claims in sampled production queries

## 7) Hardening Recommendations

- Add a nightly evaluation job with a fixed QA benchmark dataset
- Add regression thresholds to CI for retrieval and answer quality
- Add per-company model/index freshness dashboards
- Add request tracing IDs across API, worker, and ML service
- Add backup/restore drills for Mongo and model artifacts
