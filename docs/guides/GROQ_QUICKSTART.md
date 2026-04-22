# 🚀 Quick Start: Test Your Groq Integration

## You're Almost Done! Just 2 Steps Left:

### Step 1: Get Your API Key ✅

You're already on the Groq console. Just:

1. Click **"API Keys"** in the top menu
2. Click **"Create API Key"**  
3. Name it: `RAG Chatbot`
4. Click Submit
5. **COPY THE KEY** (starts with `gsk_...`)

### Step 2: Add Key to .env

Open your `.env` file and replace this line:
```env
GROQ_API_KEY=gsk_paste_your_key_here
```

With your actual key:
```env
GROQ_API_KEY=gsk_a1b2c3d4e5f6g7h8i9j0...
```

Save the file!

---

## 🧪 Test It Works

### Option A: Quick Browser Test

Once the backend restarts, open in browser:
```
http://localhost:5000/api/v1/groq/test
```

You should see:
```json
{
  "success": true,
  "model": "llama-3.1-70b-versatile",
  "message": "Hello! I'm working perfectly!",
  "usage": {
    "prompt_tokens": 15,
    "completion_tokens": 8,
    "total_tokens": 23
  }
}
```

### Option B: Test with PowerShell

```powershell
# Test Groq connection
Invoke-RestMethod http://localhost:5000/api/v1/groq/test

# Send a chat message
$body = @{
    message = "What is 2+2? Explain briefly."
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:5000/api/v1/groq/chat `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

---

## 🎯 Available Endpoints

Once your API key is added:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/groq/test` | GET | Test connection |
| `/api/v1/groq/chat` | POST | Send a chat message |
| `/api/v1/groq/chat/stream` | POST | Streaming responses |

---

## 💬 Example Chat Request

```json
POST http://localhost:5000/api/v1/groq/chat

{
  "message": "Explain RAG in one sentence",
  "history": []
}
```

Response:
```json
{
  "success": true,
  "response": "RAG (Retrieval-Augmented Generation) combines information retrieval with AI generation to provide accurate, context-aware responses based on specific documents.",
  "model": "llama-3.1-70b-versatile",
  "usage": {
    "prompt_tokens": 25,
    "completion_tokens": 32,
    "total_tokens": 57
  }
}
```

---

## 🔥 Best Models to Use

| Model | Speed | Quality | Use Case |
|-------|-------|---------|----------|
| **llama-3.1-70b-versatile** | ⚡⚡⚡ | ⭐⭐⭐⭐⭐ | **Default - Best overall** |
| llama-3.1-8b-instant | ⚡⚡⚡⚡⚡ | ⭐⭐⭐⭐ | Lightning fast responses |
| mixtral-8x7b-32768 | ⚡⚡⚡ | ⭐⭐⭐⭐ | Large context (32K tokens) |
| llama-3.3-70b-versatile | ⚡⚡⚡ | ⭐⭐⭐⭐⭐ | Newest, most capable |

To change model, update `.env`:
```env
GROQ_MODEL=llama-3.3-70b-versatile
```

---

## 🎉 What You Get FREE

- ✅ **30 requests/minute**
- ✅ **14,400 tokens/minute** 
- ✅ **Unlimited daily requests**
- ✅ **No credit card required**
- ✅ **Production-ready speed**

---

## ❓ Troubleshooting

### "Groq not configured" error?
➡️ Make sure you added your API key to `.env` and restarted the server

### Backend not restarting?
```powershell
# Kill the dev server
Get-Process node | Where-Object {$_.Path -like "*Document_bot*"} | Stop-Process -Force

# Restart
npx pnpm dev
```

### Want to see logs?
Check terminal output - you should see:
```
✅ Groq initialized with model: llama-3.1-70b-versatile
```

---

## 🚀 Next: Integrate with Your RAG System

Once Groq is working, you can:
1. Use it for chat responses in your chatbot
2. Combine with Azure AI Search for document retrieval
3. Process documents with Document Intelligence
4. Build a complete RAG pipeline!

Check `apps/api/src/services/groq.service.ts` for implementation details.
