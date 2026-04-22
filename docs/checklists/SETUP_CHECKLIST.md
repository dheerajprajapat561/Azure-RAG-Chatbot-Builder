# ✅ SETUP COMPLETION CHECKLIST

Use this checklist to verify everything is configured correctly before starting your application.

## 📋 Pre-Flight Checklist

### 1. Azure Services Created (Student Account)

- [ ] **Resource Group**: `rg-rag-chatbot-prod` created
- [ ] **Azure AI Search**: `rag-chatbot-openai` (FREE tier)
- [ ] **Blob Storage**: `ragstudentstorage` (Standard LRS)
- [ ] **Document Intelligence**: `rag-student-doc-intel` (FREE F0)
- [ ] **Application Insights**: `rag-student-logs` (FREE)
- [ ] **Cosmos DB MongoDB**: `rag-chatbot-student` (FREE tier)

### 2. External Services

- [ ] **Upstash Redis**: Created and credentials obtained
- [ ] **MongoDB Atlas**: (Optional - if not using Cosmos DB)

### 3. Storage Configuration

- [ ] Storage redundancy changed from **RA-GRS to LRS** (saves $2/month)
- [ ] **"documents"** container created in Blob Storage
- [ ] Container access level set to **Private**

### 4. Environment File (.env)

- [ ] `.env` file exists in project root
- [ ] All placeholders replaced with actual values:
  - [ ] `AZURE_SEARCH_API_KEY` - no "YOUR_*_HERE"
  - [ ] `AZURE_STORAGE_CONNECTION_STRING` - no "YOUR_*_HERE"
  - [ ] `MONGODB_URI` - password replaced
  - [ ] `REDIS_URL` - password replaced
  - [ ] `AZURE_OPENAI_ENDPOINT` - (create in personal account)
  - [ ] `AZURE_OPENAI_API_KEY` - (create in personal account)

### 5. Credentials Retrieved

Run the PowerShell script to auto-retrieve credentials:

```powershell
cd Document_bot
.\get-credentials.ps1
```

Then verify each credential:

- [ ] Azure AI Search API Key retrieved
- [ ] Storage Connection String retrieved
- [ ] Document Intelligence API Key retrieved
- [ ] Application Insights Key retrieved
- [ ] MongoDB password obtained from Azure Portal
- [ ] Redis password obtained from Upstash dashboard

### 6. Azure OpenAI Setup (Personal Account)

⚠️ **This must be done in a DIFFERENT account (not student)**

- [ ] Switched to personal/work Azure account
- [ ] Requested Azure OpenAI access at https://aka.ms/oai/access
- [ ] Access approved (1-2 business days wait)
- [ ] Created Azure OpenAI service in personal account
- [ ] Deployed **gpt-4o** model (50K TPM or higher)
- [ ] Deployed **text-embedding-3-large** model (100K TPM or higher)
- [ ] Retrieved endpoint and API key
- [ ] Added to `.env` file

### 7. Dependencies Installed

```powershell
cd Document_bot
pnpm install
```

- [ ] Root dependencies installed
- [ ] Frontend dependencies installed (`apps/web`)
- [ ] Backend dependencies installed (`apps/api`)
- [ ] Shared packages installed (`packages/types`)

### 8. Local Infrastructure

```powershell
docker-compose up -d
```

- [ ] Docker Desktop installed and running
- [ ] MongoDB container running (if using local MongoDB)
- [ ] Redis container running (if not using Upstash)
- [ ] All containers healthy

### 9. Test Connection to Services

```powershell
# Test Azure AI Search
curl "https://rag-chatbot-openai.search.windows.net/indexes?api-version=2023-11-01" `
  -H "api-key: YOUR_SEARCH_KEY"
# Should return JSON with indexes list

# Test Blob Storage
az storage blob list `
  --account-name ragstudentstorage `
  --container-name documents `
  --auth-mode login
# Should return empty list (no blobs yet)

# Test Document Intelligence
curl "https://rag-student-doc-intel.cognitiveservices.azure.com/formrecognizer/documentModels?api-version=2023-07-31" `
  -H "Ocp-Apim-Subscription-Key: YOUR_DOC_KEY"
# Should return list of available models

# Test MongoDB (if using Cosmos DB)
# Use connection string from .env

# Test Redis (if using Upstash)
redis-cli -h pleasing-owl-75323.upstash.io -p 6379 -a YOUR_PASSWORD --tls ping
# Should return: PONG
```

### 10. Application Startup

```powershell
# Start development servers
pnpm dev
```

- [ ] Backend starts without errors on http://localhost:5000
- [ ] Frontend starts without errors on http://localhost:3000
- [ ] No connection errors in console
- [ ] Health check endpoint works: http://localhost:5000/health

---

## 🧪 Functional Tests

Once the application is running, test these features:

### Basic Functionality

- [ ] Open http://localhost:3000 in browser
- [ ] Homepage loads without errors
- [ ] Can navigate to different pages
- [ ] No console errors in browser DevTools

### Company Management

- [ ] Can create a new company via API:
  ```powershell
  curl -X POST http://localhost:5000/api/v1/companies `
    -H "Content-Type: application/json" `
    -d '{"name":"Test Company","ownerId":"user_123"}'
  ```
- [ ] Company appears in database
- [ ] Can retrieve company details

### Document Upload

- [ ] Document upload form is visible
- [ ] Can select a PDF file (< 100MB)
- [ ] Upload progress shows
- [ ] Document status changes: uploading → processing → chunking → embedding → indexing → ready
- [ ] Document appears in list
- [ ] Can view document details

### Chat Functionality

- [ ] Chat interface loads
- [ ] Can type a message
- [ ] Can send message (Enter or Send button)
- [ ] Response streams in real-time (if OpenAI configured)
- [ ] Sources/citations appear below answer
- [ ] Can copy message
- [ ] Can provide feedback (thumbs up/down)

---

## 🚨 Common Issues and Solutions

### Issue: "Connection refused" errors

**Solution:**
- Check if all services are running
- Verify `.env` file has correct endpoints
- Ensure no typos in connection strings

### Issue: "Unauthorized" or "Access denied"

**Solution:**
- Verify API keys are correct
- Check if keys are not expired
- Ensure no extra spaces in `.env` values

### Issue: "Document processing stuck"

**Solution:**
- Check backend logs for errors
- Verify Document Intelligence quota (500 pages/month on free tier)
- Check if Azure services are responding

### Issue: "MongoDB connection timeout"

**Solution:**
- Check if MongoDB password is correct
- Verify network access settings in Cosmos DB (allow all IPs)
- Test connection string separately

### Issue: "Redis connection failed"

**Solution:**
- Check if Redis password is correct
- Verify Upstash endpoint is reachable
- Test with redis-cli

---

## 📊 Cost Monitoring

After everything is running:

```powershell
# Check Azure spending
az consumption usage list --output table

# Check current month costs
az consumption budget list --output table
```

**Expected costs** (Student Account):
- AI Search: $0 (FREE)
- Storage: ~$2/month (with LRS)
- Document Intelligence: $0 (FREE)
- App Insights: $0 (FREE)
- Cosmos DB: $0 (FREE)
- **Total: ~$2/month** ✅

---

## ✅ Final Verification

If you can check ALL of these, you're ready to go:

- [x] All Azure services created
- [x] All credentials in `.env` file
- [x] Application starts without errors
- [x] Can upload a document
- [x] Can ask a question and get answer
- [x] Costs are within budget

---

## 🎉 Success!

If everything above is checked, congratulations! Your RAG Chatbot Builder is fully configured and ready for development.

**Next steps:**
1. Read `docs/GETTING_STARTED.md` for usage guide
2. Review `docs/ARCHITECTURE.md` to understand the system
3. Start building features!

---

**Need help?** Check `docs/guides/CREDENTIALS_GUIDE.md` or `docs/TROUBLESHOOTING.md`

**Date:** April 15, 2026
