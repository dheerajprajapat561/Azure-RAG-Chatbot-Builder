# Quick Check: Which Azure Services Work in Student Account?

## ✅ FREE Services Available in Azure Student Account:

### AI & ML Services (F0/Free Tier):

| Service | Free Tier | Limits | Your Status |
|---------|-----------|--------|-------------|
| **Azure AI Search** | FREE | 50 MB storage, 10K docs | ✅ Already created |
| **Document Intelligence** | F0 | 500 pages/month | ✅ Already created |
| **Computer Vision** | F0 | 5,000 transactions/month | Available to create |
| **Translator** | F0 | 2M characters/month | Available to create |
| **Language Service** | F0 | 5,000 records/month | Available to create |
| **Face API** | F0 | 30,000 transactions/month | Available to create |
| **Content Moderator** | F0 | 5,000 transactions/month | Available to create |
| **Custom Vision** | F0 | 2 projects, limited training | Available to create |
| **Speech Services** | F0 | 5 hours/month | Available to create |
| **Anomaly Detector** | F0 | 20,000 transactions/month | Available to create |

### Storage & Data Services:

| Service | Free Tier | Limits |
|---------|-----------|--------|
| **Blob Storage** | Student | 100 GB | ✅ Already created |
| **Cosmos DB** | FREE tier | 1000 RU/s, 25 GB | ✅ Already created |
| **Redis (Upstash)** | External FREE | 10K commands/day | ✅ Already configured |

## ❌ NOT Available in Student Account:

| Service | Why Not Available |
|---------|-------------------|
| **Azure OpenAI** | Requires enterprise/personal account + approval |
| **Azure Machine Learning** | Requires compute credits beyond student $100 |
| **Bot Services** | Limited in student accounts |
| **Foundry** | Not a standalone Azure service |

## 💡 For Your RAG Chatbot - What You Need:

### Current Setup (All Working ✅):
- Azure AI Search (FREE) - for document indexing
- Document Intelligence (F0) - for PDF processing
- Blob Storage - for document storage
- Cosmos DB - for metadata/chat history
- Redis (Upstash) - for caching

### Missing Piece - Chat Generation:
❌ Azure OpenAI - **Not available in student account**

### ✅ Solution - Use FREE Alternatives:

**Best Option: Groq API**
- 100% FREE
- No student account restrictions
- Ultra-fast responses
- Llama 3.1 70B model (excellent quality)
- Get key: https://console.groq.com

**Alternative Options:**
1. OpenAI Direct API - $5 free credit
2. Together AI - $25 free credit
3. Hugging Face Inference - FREE tier
4. Cohere - FREE tier

## How to Test Services in Your Student Account:

### Method 1: Try Creating via Portal
1. Go to Azure Portal
2. Click "Create a resource"
3. Search for the service name
4. Look for **"F0" or "Free"** pricing tier
5. If you see it → ✅ Available
6. If only paid tiers → ❌ Not available

### Method 2: Check Pricing Tiers
Services with **F0 tier** work in student accounts:
```
F0 = Free tier (available)
S0/S1/etc = Standard tier (may require credits)
```

## 🎓 Student Account Limitations:

Your Azure for Students subscription includes:
- **$100 credit** (expires in 12 months)
- **FREE services** (F0 tiers - no credit consumption)
- Some premium services **blocked** (like Azure OpenAI)

## Recommendation for Your Project:

### Keep Using (Already Created ✅):
- Azure AI Search (FREE)
- Document Intelligence (F0)
- Blob Storage (student)
- Cosmos DB (FREE tier)

### Add FREE External Service:
- Groq API for chat (FREE, unlimited)

### Don't Try to Create:
- Azure OpenAI (won't work)
- Azure ML (too expensive for student credits)

## Total Cost for Your Setup:

| Component | Cost |
|-----------|------|
| Azure AI Search | $0 (FREE tier) |
| Document Intelligence | $0 (F0 tier) |
| Blob Storage | $0.01-0.05/month (student) |
| Cosmos DB | $0 (FREE tier) |
| Upstash Redis | $0 (FREE tier) |
| **Groq API** | **$0 (FREE)** |
| **Total** | **~$0.05/month** |

This is perfect for a student project! 🎉
