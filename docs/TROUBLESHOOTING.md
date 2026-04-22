# 🔧 Troubleshooting Guide

Common issues and solutions for RAG Chatbot Builder.

## Table of Contents

- [Development Environment](#development-environment)
- [Azure Services](#azure-services)
- [Document Processing](#document-processing)
- [Chat & RAG Pipeline](#chat--rag-pipeline)
- [Deployment Issues](#deployment-issues)
- [Performance Issues](#performance-issues)
- [Database Issues](#database-issues)

---

## Development Environment

### Issue: `pnpm install` fails

**Symptoms:**
```
ERR_PNPM_FETCH_404 GET https://registry.npmjs.org/@types/node: Not Found - 404
```

**Solutions:**
```bash
# Clear pnpm cache
pnpm store prune

# Delete node_modules and lock file
rm -rf node_modules pnpm-lock.yaml

# Reinstall
pnpm install

# If still failing, check npm registry
npm config get registry
# Should be: https://registry.npmjs.org/

# Reset if needed
npm config set registry https://registry.npmjs.org/
```

---

### Issue: Docker containers won't start

**Symptoms:**
```
Error response from daemon: Conflict. The container name "/mongodb" is already in use
```

**Solutions:**
```bash
# Stop all containers
docker-compose down

# Remove volumes (WARNING: deletes data)
docker-compose down -v

# Restart
docker-compose up -d

# Check container logs
docker-compose logs mongodb
docker-compose logs redis
```

---

### Issue: Frontend fails to connect to backend

**Symptoms:**
- Console error: `Failed to fetch`
- Network error in browser DevTools

**Solutions:**

1. **Check backend is running**:
```bash
curl http://localhost:5000/health
# Should return: {"status":"healthy"}
```

2. **Check CORS configuration** (`apps/api/src/index.ts`):
```typescript
app.use(cors({
  origin: 'http://localhost:3000', // Must match frontend URL
  credentials: true
}));
```

3. **Check environment variable**:
```bash
# In apps/web/.env.local
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

---

## Azure Services

### Issue: Azure OpenAI returns 401 Unauthorized

**Symptoms:**
```
Error: Unauthorized. Access token is missing or invalid.
```

**Solutions:**

1. **Verify API key**:
```bash
# Test with curl
curl https://YOUR_ENDPOINT.openai.azure.com/openai/deployments/gpt-4o/chat/completions?api-version=2024-02-15-preview \
  -H "api-key: YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Hi"}]}'
```

2. **Check environment variables**:
```bash
# In .env
AZURE_OPENAI_ENDPOINT=https://YOUR_NAME.openai.azure.com
AZURE_OPENAI_API_KEY=abc123...
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o
```

3. **Verify deployment name** in Azure Portal:
   - Go to Azure OpenAI resource
   - Deployments → Check exact name (case-sensitive)

---

### Issue: Azure AI Search index not found

**Symptoms:**
```
Error: The index 'rag-chatbot-index' was not found
```

**Solutions:**

1. **Auto-create on first document upload** - the index is created automatically

2. **Manually create via script**:
```typescript
// apps/api/src/scripts/create-index.ts
import { azureSearchService } from '../services/azureSearch';

await azureSearchService.createIndex('rag-chatbot-index');
```

3. **Verify in Azure Portal**:
   - Azure AI Search → Indexes
   - Should see `rag-chatbot-index`

---

### Issue: Blob storage upload fails

**Symptoms:**
```
Error: Container 'documents' does not exist
```

**Solutions:**

1. **Create container**:
```bash
az storage container create \
  --name documents \
  --connection-string "YOUR_CONNECTION_STRING"
```

2. **Check connection string**:
```bash
# Get from Azure Portal
az storage account show-connection-string \
  --name YOUR_STORAGE_ACCOUNT \
  --resource-group rg-rag-chatbot-prod
```

3. **Verify environment variable**:
```bash
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;...
AZURE_STORAGE_CONTAINER_NAME=documents
```

---

### Issue: Azure Document Intelligence quota exceeded

**Symptoms:**
```
Error: (429) Too many requests
```

**Solutions:**

1. **Check quota** in Azure Portal:
   - Document Intelligence → Quotas
   - Free tier: 500 pages/month
   - S0 tier: 500 pages/second

2. **Implement retry logic** (already in code):
```typescript
// apps/api/src/services/documentProcessor.ts
const maxRetries = 3;
for (let i = 0; i < maxRetries; i++) {
  try {
    return await docIntelligence.analyzeDocument(...);
  } catch (error) {
    if (error.status === 429) {
      await sleep(2000 * (i + 1)); // Exponential backoff
      continue;
    }
    throw error;
  }
}
```

3. **Upgrade tier** if needed

---

## Document Processing

### Issue: Document stuck in "processing" status

**Symptoms:**
- Document uploaded successfully
- Status remains "processing" for > 5 minutes

**Solutions:**

1. **Check backend logs**:
```bash
# Docker logs
docker-compose logs api

# Azure App Service logs
az webapp log tail --name rag-chatbot-api --resource-group rg-rag-chatbot-prod
```

2. **Look for specific errors**:
   - `Error extracting text` → Document Intelligence issue
   - `Error generating embeddings` → Azure OpenAI issue
   - `Error indexing chunks` → Azure Search issue

3. **Retry processing**:
```bash
curl -X POST http://localhost:5000/api/v1/admin/reindex/COMPANY_ID
```

4. **Check document format**:
   - Supported: PDF, DOCX, TXT, MD
   - Max size: 100MB
   - If scanned PDF, ensure OCR is working

---

### Issue: Embeddings generation is slow

**Symptoms:**
- Processing takes > 2 minutes per document
- Logs show: `Generating embeddings for 150 chunks...`

**Solutions:**

1. **Increase batch size** (`apps/api/src/services/azureOpenAI.ts`):
```typescript
const BATCH_SIZE = 16; // Increase from 8
```

2. **Increase Azure OpenAI quota**:
   - Go to Azure Portal → Quotas
   - Request increase (e.g., 100K → 500K TPM)

3. **Reduce chunk size** (`apps/api/src/services/documentProcessor.ts`):
```typescript
const chunkSize = 500; // Reduce from 1000
// Fewer chunks = faster processing
```

---

### Issue: Chunks not appearing in AI Search

**Symptoms:**
- Document status: "ready"
- `chunkCount: 0` in database
- No search results for queries

**Solutions:**

1. **Check chunk generation**:
```typescript
// Add logging
logger.info('Chunks generated', { chunkCount: chunks.length });
```

2. **Verify index schema**:
```bash
# List documents in index
curl https://YOUR_SEARCH.search.windows.net/indexes/rag-chatbot-index/docs?api-version=2023-11-01 \
  -H "api-key: YOUR_KEY"
```

3. **Re-index document**:
```bash
curl -X POST http://localhost:5000/api/v1/admin/reindex/COMPANY_ID
```

---

## Chat & RAG Pipeline

### Issue: Chat returns "No relevant documents found"

**Symptoms:**
- Documents uploaded successfully
- Query returns no results

**Solutions:**

1. **Verify documents are indexed**:
```bash
# Check document count in database
db.documents.countDocuments({ 
  companyId: 'YOUR_COMPANY_ID', 
  status: 'ready' 
})
```

2. **Test search directly**:
```bash
curl -X POST https://YOUR_SEARCH.search.windows.net/indexes/rag-chatbot-index/docs/search?api-version=2023-11-01 \
  -H "api-key: YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "search": "test query",
    "top": 5,
    "filter": "companyId eq '\''YOUR_COMPANY_ID'\''"
  }'
```

3. **Check filter syntax**:
```typescript
// Ensure companyId filter is correct
const filter = `companyId eq '${companyId}'`;
```

---

### Issue: Streaming responses not working

**Symptoms:**
- Full response appears at once instead of streaming
- Frontend shows loading spinner indefinitely

**Solutions:**

1. **Check Socket.io connection**:
```typescript
// Frontend console
socket.on('connect', () => console.log('Connected'));
socket.on('disconnect', () => console.log('Disconnected'));
```

2. **Verify backend streaming**:
```typescript
// apps/api/src/routes/chat.ts
for await (const chunk of ragPipeline.executeStreamingRAGQuery(...)) {
  socket.emit('chunk', chunk);
}
```

3. **Check CORS for WebSocket**:
```typescript
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN,
    methods: ['GET', 'POST']
  }
});
```

---

### Issue: Responses are slow (> 5 seconds)

**Symptoms:**
- Query takes > 5 seconds to respond
- No streaming, just slow

**Solutions:**

1. **Enable caching** (verify Redis is running):
```bash
redis-cli ping
# Should return: PONG
```

2. **Check cache hit rate**:
```bash
redis-cli INFO stats | grep keyspace_hits
```

3. **Reduce search results**:
```typescript
// apps/api/src/services/ragPipeline.ts
const topK = 3; // Reduce from 5
```

4. **Check network latency** to Azure:
```bash
curl -w "@curl-format.txt" -o /dev/null -s https://YOUR_ENDPOINT.openai.azure.com
```

---

### Issue: Responses hallucinate or ignore sources

**Symptoms:**
- Answer doesn't match document content
- Makes up information

**Solutions:**

1. **Strengthen system prompt**:
```typescript
const systemPrompt = `You are a helpful assistant. 
CRITICAL RULES:
1. ONLY use information from the provided context
2. If the answer is not in the context, say "I don't have information about that"
3. NEVER make up information
4. Always cite sources with [Source: filename.pdf, Page X]`;
```

2. **Lower temperature**:
```typescript
temperature: 0.3 // More deterministic, less creative
```

3. **Check context window**:
```typescript
logger.info('Context sent to GPT', { 
  contextLength: context.length,
  sources: sources.map(s => s.fileName)
});
```

---

## Deployment Issues

### Issue: Azure App Service deployment fails

**Symptoms:**
```
Error: Failed to deploy web package to App Service.
```

**Solutions:**

1. **Check build output**:
```bash
cd apps/api
pnpm build
# Should complete without errors
```

2. **Verify package.json start script**:
```json
{
  "scripts": {
    "start": "node dist/index.js"
  }
}
```

3. **Check App Service logs**:
```bash
az webapp log tail --name rag-chatbot-api --resource-group rg-rag-chatbot-prod
```

4. **Manually deploy**:
```bash
az webapp deploy \
  --resource-group rg-rag-chatbot-prod \
  --name rag-chatbot-api \
  --src-path ./deploy.zip \
  --type zip
```

---

### Issue: Vercel deployment succeeds but site is broken

**Symptoms:**
- Build completes successfully
- Site shows blank page or errors

**Solutions:**

1. **Check build logs** in Vercel dashboard

2. **Verify environment variables** in Vercel:
```
NEXT_PUBLIC_API_URL = https://rag-chatbot-api.azurewebsites.net/api/v1
```

3. **Test production build locally**:
```bash
cd apps/web
pnpm build
pnpm start
```

4. **Check browser console** for errors

---

### Issue: GitHub Actions workflow fails

**Symptoms:**
```
Error: Process completed with exit code 1.
```

**Solutions:**

1. **Check workflow logs** in GitHub Actions tab

2. **Verify secrets** are set:
   - `AZURE_WEBAPP_PUBLISH_PROFILE`
   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`

3. **Test workflow locally**:
```bash
# Install act
brew install act

# Run workflow
act push
```

---

## Performance Issues

### Issue: High Azure costs

**Symptoms:**
- Cost dashboard shows > $500/month
- OpenAI charges are high

**Solutions:**

1. **Enable caching** (should reduce costs by 80%):
```typescript
// Verify in apps/api/src/services/ragPipeline.ts
const cached = await getCachedRAGResult(cacheKey);
if (cached) return cached;
```

2. **Reduce embedding dimensions**:
```typescript
// Use smaller model
const embeddingModel = 'text-embedding-ada-002'; // instead of text-embedding-3-large
```

3. **Batch operations**:
```typescript
// Batch embeddings (already implemented)
await generateEmbeddings(allChunks, { batch: true });
```

4. **Set budget alerts** in Azure Portal

---

### Issue: MongoDB connection timeouts

**Symptoms:**
```
Error: connection timed out
```

**Solutions:**

1. **Check MongoDB Atlas IP whitelist**:
   - Add Azure App Service outbound IPs
   - Or allow 0.0.0.0/0 (less secure)

2. **Increase connection timeout**:
```typescript
mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 30000, // 30 seconds
  socketTimeoutMS: 45000
});
```

3. **Check connection string**:
```
mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

---

### Issue: Redis connection refused

**Symptoms:**
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solutions:**

1. **Check Redis is running**:
```bash
docker ps | grep redis
```

2. **Check Redis URL**:
```bash
# Local
REDIS_URL=redis://localhost:6379

# Azure Cache for Redis
REDIS_URL=rediss://:password@name.redis.cache.windows.net:6380
```

3. **Fallback to in-memory cache**:
```typescript
// apps/api/src/config/redis.ts
let redisClient = null;
try {
  redisClient = createClient({ url: REDIS_URL });
} catch (error) {
  logger.warn('Redis unavailable, using in-memory cache');
}
```

---

## Database Issues

### Issue: Document count doesn't decrease after deletion

**Symptoms:**
- Delete a document
- Company `documentCount` stays the same

**Solutions:**

Fix the delete handler:
```typescript
// apps/api/src/routes/documents.ts
await Document.findByIdAndDelete(documentId);

// Update company count
await Company.findByIdAndUpdate(companyId, {
  $inc: { documentCount: -1 }
});
```

---

### Issue: Duplicate messages in conversation

**Symptoms:**
- Same message appears twice
- Race condition in Socket.io

**Solutions:**

Add idempotency:
```typescript
// Frontend: Deduplicate messages
const [messages, setMessages] = useState<Map<string, ChatMessage>>(new Map());

socket.on('message', (msg) => {
  setMessages(prev => new Map(prev).set(msg.id, msg));
});
```

---

## Getting More Help

If your issue isn't listed here:

1. **Check Application Insights** for detailed error logs
2. **Search GitHub Issues**: https://github.com/yourusername/rag-chatbot/issues
3. **Ask in Discussions**: https://github.com/yourusername/rag-chatbot/discussions
4. **Email support**: support@ragchatbot.com

When reporting an issue, include:
- Error message (full stack trace)
- Steps to reproduce
- Environment (Node version, OS, browser)
- Relevant logs
- Screenshots if applicable

---

**Last Updated**: 2026-04-15
