# 🚀 FREE Groq API Setup for Your Chatbot

## Why Groq Instead of Azure OpenAI?

✅ **100% FREE** - Works with student account  
✅ **No approval needed** - Azure OpenAI requires personal account + approval  
✅ **Ultra-fast** - Fastest inference speed available  
✅ **Good quality** - Llama 3.1 70B rivals GPT-4 performance  

## Step 1: Get Your Free Groq API Key

1. Go to **https://console.groq.com**
2. Sign up with your email (free account)
3. Navigate to **API Keys** section
4. Click **"Create API Key"**
5. Copy the key (starts with `gsk_...`)

## Step 2: Update Your .env File

Open `.env` and replace:
```env
GROQ_API_KEY=YOUR_GROQ_API_KEY_HERE
```

With your actual key:
```env
GROQ_API_KEY=gsk_your_actual_key_here
```

## Step 3: Install Groq SDK

Run in terminal:
```bash
pnpm add groq-sdk
```

## Available Models (All FREE):

| Model | Speed | Quality | Best For |
|-------|-------|---------|----------|
| `llama-3.1-70b-versatile` | Fast | Excellent | **Recommended** - Best balance |
| `llama-3.1-8b-instant` | Ultra-fast | Good | Quick responses |
| `mixtral-8x7b-32768` | Fast | Very Good | Large context (32K tokens) |
| `gemma2-9b-it` | Fast | Good | Lightweight tasks |

## Step 4: Code Integration

The chatbot will automatically use Groq if `GROQ_API_KEY` is set. Otherwise, it falls back to Azure OpenAI.

### Example Chat Request:
```typescript
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const completion = await groq.chat.completions.create({
  messages: [
    { role: "system", content: "You are a helpful assistant." },
    { role: "user", content: "Hello!" }
  ],
  model: "llama-3.1-70b-versatile",
  temperature: 0.7,
  max_tokens: 1024,
});

console.log(completion.choices[0].message.content);
```

## Rate Limits (Free Tier):

- **Requests per minute**: 30
- **Tokens per minute**: 14,400
- **Daily requests**: Unlimited!

This is more than enough for a student project chatbot.

## Embeddings for RAG

For embeddings (document search), use one of these free options:

### Option 1: Local Embeddings (FREE, no API needed)
```bash
pnpm add @xenova/transformers
```
Uses `all-MiniLM-L6-v2` model locally - completely free!

### Option 2: Voyage AI (FREE tier)
- https://www.voyageai.com
- Better quality than local
- 50M free tokens/month

### Option 3: Cohere (FREE tier)
- https://cohere.com
- embed-english-v3.0 model
- 1000 requests/month free

## Cost Comparison:

| Service | Student Account | Monthly Cost |
|---------|----------------|--------------|
| **Groq** | ✅ Works | **$0** (FREE) |
| Azure OpenAI | ❌ Requires approval | $50-100+ |
| OpenAI Direct | ✅ Works | $5-20 |
| Together AI | ✅ Works | $25 free credit |

## What Services from Azure ARE Free in Student Account?

From your list, these work in Azure Student:

✅ **Azure AI Search** (FREE tier) - You already have this!  
✅ **Document Intelligence** (FREE F0) - You already have this!  
✅ **Computer Vision** (FREE F0) - 5,000 transactions/month  
✅ **Translator** (FREE F0) - 2M chars/month  
✅ **Language Service** (FREE F0) - Text analytics  
✅ **Face API** (FREE F0) - 30,000 transactions/month  

❌ **Azure OpenAI** - NOT available in student accounts  
❌ **Azure Machine Learning** - Complex, requires credits  

## Recommended Setup for Student Project:

1. **Chat/Generation**: Groq API (FREE)
2. **Embeddings**: Local with Transformers.js (FREE)
3. **Document Processing**: Azure Document Intelligence (FREE F0) ✅
4. **Search**: Azure AI Search (FREE tier) ✅
5. **Storage**: Azure Blob Storage (Student account) ✅

## Next Steps:

1. Get Groq API key: https://console.groq.com
2. Update `.env` with your key
3. Run `pnpm add groq-sdk`
4. Test your chatbot!

## Questions?

- Groq Docs: https://console.groq.com/docs
- Groq Playground: https://console.groq.com/playground
- Model Comparison: https://console.groq.com/models
