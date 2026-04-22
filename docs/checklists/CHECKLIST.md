# ✅ Deployment Verification Checklist

Use this checklist to verify your RAG Chatbot Builder deployment is working correctly.

## 🔧 Pre-Deployment Checklist

### Local Development Setup

- [ ] Node.js 20+ installed (`node --version`)
- [ ] pnpm installed (`pnpm --version`)
- [ ] Docker Desktop running (`docker ps`)
- [ ] Git repository cloned
- [ ] Dependencies installed (`pnpm install`)
- [ ] `.env` file created and configured
- [ ] MongoDB connection string added to `.env`
- [ ] Redis URL added to `.env` (if using external)
- [ ] Docker containers started (`docker-compose up -d`)
- [ ] Frontend starts successfully (`cd apps/web && pnpm dev`)
- [ ] Backend starts successfully (`cd apps/api && pnpm dev`)
- [ ] No errors in browser console (http://localhost:3000)
- [ ] No errors in backend logs

### Azure Services Setup

- [ ] Azure subscription active
- [ ] Resource group created (`rg-rag-chatbot-prod`)
- [ ] Azure OpenAI service created
- [ ] GPT-4o deployment created (deployment name: `gpt-4o`)
- [ ] GPT-4o deployment capacity: 50K TPM minimum
- [ ] text-embedding-3-large deployment created
- [ ] Embedding deployment capacity: 100K TPM minimum
- [ ] Azure AI Search service created (Standard tier)
- [ ] Search index created (or will be auto-created)
- [ ] Azure Blob Storage account created
- [ ] `documents` container created (private access)
- [ ] Azure Document Intelligence service created
- [ ] All service endpoints noted
- [ ] All API keys securely stored
- [ ] Azure Key Vault created (recommended)
- [ ] Secrets added to Key Vault
- [ ] App Service Plan created (P1v3 or higher)
- [ ] App Service created for backend
- [ ] Application Insights enabled

## 🚀 Deployment Checklist

### Backend Deployment

- [ ] Environment variables configured in App Service
- [ ] `MONGODB_URI` set correctly
- [ ] `REDIS_URL` set correctly (if using external Redis)
- [ ] `AZURE_OPENAI_ENDPOINT` set
- [ ] `AZURE_OPENAI_API_KEY` set
- [ ] `AZURE_OPENAI_DEPLOYMENT_NAME` set to `gpt-4o`
- [ ] `AZURE_OPENAI_EMBEDDING_DEPLOYMENT` set
- [ ] `AZURE_SEARCH_ENDPOINT` set
- [ ] `AZURE_SEARCH_API_KEY` set
- [ ] `AZURE_SEARCH_INDEX_NAME` set
- [ ] `AZURE_STORAGE_CONNECTION_STRING` set
- [ ] `AZURE_STORAGE_CONTAINER_NAME` set to `documents`
- [ ] `AZURE_DOC_INTELLIGENCE_ENDPOINT` set
- [ ] `AZURE_DOC_INTELLIGENCE_API_KEY` set
- [ ] `NODE_ENV` set to `production`
- [ ] `PORT` set to `8080` (or default)
- [ ] `CORS_ORIGIN` set to frontend URL
- [ ] Backend code built (`pnpm build`)
- [ ] Backend deployed to App Service
- [ ] Deployment successful (no errors in portal)
- [ ] App Service started
- [ ] Health check endpoint works (`/health`)
- [ ] Health check returns 200 status
- [ ] HTTPS enforced on App Service
- [ ] Custom domain configured (optional)
- [ ] SSL certificate bound (optional)

### Frontend Deployment

- [ ] Vercel account created/logged in
- [ ] Vercel CLI installed (`vercel --version`)
- [ ] Project linked to Vercel (`vercel link`)
- [ ] Environment variables set in Vercel dashboard
- [ ] `NEXT_PUBLIC_API_URL` set to backend URL
- [ ] `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` set (if using Clerk)
- [ ] `CLERK_SECRET_KEY` set (if using Clerk)
- [ ] Frontend built successfully (`pnpm build`)
- [ ] No build errors
- [ ] Frontend deployed (`vercel --prod`)
- [ ] Deployment successful
- [ ] Production URL accessible
- [ ] Custom domain configured (optional)
- [ ] DNS records updated (if custom domain)
- [ ] SSL certificate active

## ✅ Functional Testing

### Basic Functionality

- [ ] Frontend loads without errors
- [ ] Backend health endpoint responds (`GET /health`)
- [ ] Can create a new company (`POST /api/v1/companies`)
- [ ] Company appears in database
- [ ] Can retrieve company details (`GET /api/v1/companies/:id`)

### Document Upload & Processing

- [ ] Upload form visible on frontend
- [ ] Can select a PDF file (< 100MB)
- [ ] Upload progress shows correctly
- [ ] File uploads to Azure Blob Storage
- [ ] Document record created in MongoDB
- [ ] Document status: `uploading`
- [ ] After 5-10 seconds, status changes to `processing`
- [ ] After processing, status changes to `chunking`
- [ ] Then `embedding`
- [ ] Then `indexing`
- [ ] Finally `ready` (total time ~30-60 seconds for 10-page PDF)
- [ ] Document appears in list (`GET /api/v1/documents/:companyId`)
- [ ] `chunkCount` > 0
- [ ] Can view document details
- [ ] Can delete document
- [ ] Deletion removes from Blob Storage
- [ ] Deletion removes from AI Search index
- [ ] Deletion removes from MongoDB

### Chat Functionality

- [ ] Chat interface loads
- [ ] Can type a message
- [ ] Send button enabled
- [ ] Message sends when clicking Send
- [ ] Message sends when pressing Enter
- [ ] User message appears in chat
- [ ] Loading indicator shows
- [ ] Assistant response streams in real-time
- [ ] Full response completes
- [ ] Sources/citations displayed below answer
- [ ] Sources link to correct documents
- [ ] Page numbers shown (if available)
- [ ] Can click "Copy" button
- [ ] Message copied to clipboard
- [ ] Can click thumbs up/down
- [ ] Feedback recorded in database
- [ ] Can send follow-up question
- [ ] Context maintained across messages
- [ ] Can create new conversation
- [ ] Old messages persist

### RAG Quality

- [ ] Ask: "What is this document about?"
- [ ] Response is relevant to uploaded document
- [ ] Ask: "What does it say about [specific topic]?"
- [ ] Response cites specific sections
- [ ] Sources match the content
- [ ] Ask: "Tell me about something not in the documents"
- [ ] Response indicates information not found (or refuses to answer)
- [ ] No hallucinations about company-specific data
- [ ] Upload second document on different topic
- [ ] Ask question about first document
- [ ] Response still uses first document only (correct filtering)
- [ ] Ask question about second document
- [ ] Response switches to second document

### Performance

- [ ] Document upload completes in < 2 minutes (10-page PDF)
- [ ] Query response time < 3 seconds (cold start)
- [ ] Query response time < 2 seconds (warm/cached)
- [ ] Streaming starts in < 500ms
- [ ] No timeout errors
- [ ] Multiple concurrent uploads work
- [ ] Multiple concurrent queries work

### Security

- [ ] Cannot access other company's documents via API
- [ ] Cannot access other company's conversations
- [ ] CORS properly configured
- [ ] Unauthorized API calls return 401
- [ ] Invalid company ID returns 404
- [ ] Malformed requests return 400
- [ ] XSS protection active (test with `<script>alert('xss')</script>`)
- [ ] SQL injection protection (test with `'; DROP TABLE--`)
- [ ] File upload validates file types
- [ ] File upload rejects files > 100MB
- [ ] Rate limiting active (10 requests in 1 minute triggers 429)

## 📊 Monitoring & Logging

### Application Insights

- [ ] Application Insights resource visible in Azure Portal
- [ ] Requests being logged
- [ ] Dependencies tracked (OpenAI, Search, Storage)
- [ ] Exceptions captured
- [ ] Custom metrics visible (tokens used, latency)
- [ ] Performance metrics available
- [ ] Can query logs with Kusto (KQL)

### Logging

- [ ] Backend logs visible in App Service Logs
- [ ] Log level set correctly (INFO in production)
- [ ] No ERROR logs on startup
- [ ] Requests logged with duration
- [ ] Errors logged with stack traces
- [ ] Document processing steps logged
- [ ] RAG pipeline steps logged

### Cost Monitoring

- [ ] Cost Management enabled in Azure Portal
- [ ] Budget alert configured ($100/month recommended)
- [ ] Budget notification emails working
- [ ] Can view cost breakdown by service
- [ ] OpenAI usage tracked
- [ ] Storage usage tracked

## 🔄 CI/CD Pipeline

- [ ] GitHub repository connected
- [ ] GitHub Actions workflows exist (`.github/workflows/`)
- [ ] CI workflow runs on pull requests
- [ ] Tests run in CI
- [ ] Linting runs in CI
- [ ] CD workflow runs on push to main
- [ ] Backend deploys to Azure App Service
- [ ] Frontend deploys to Vercel
- [ ] Deployment status visible in GitHub
- [ ] Failed deployments trigger notifications

## 🎨 User Experience

### Frontend

- [ ] Homepage loads in < 2 seconds
- [ ] Images load correctly
- [ ] Fonts load correctly
- [ ] No console errors
- [ ] No console warnings (except dev warnings)
- [ ] Responsive design works on mobile
- [ ] Responsive design works on tablet
- [ ] Works in Chrome
- [ ] Works in Firefox
- [ ] Works in Safari
- [ ] Works in Edge
- [ ] Dark mode works (if implemented)
- [ ] Accessibility: keyboard navigation works
- [ ] Accessibility: screen reader compatible

### Chat Interface

- [ ] Chat input autofocuses
- [ ] Placeholder text visible
- [ ] Send button disabled when empty
- [ ] Send button enabled when typing
- [ ] Shift+Enter creates new line
- [ ] Enter sends message
- [ ] Scrolls to latest message automatically
- [ ] Timestamps displayed correctly
- [ ] User avatar vs assistant avatar different
- [ ] Long messages wrap correctly
- [ ] Code blocks formatted correctly (if supported)
- [ ] Links clickable
- [ ] Can scroll up to see history

## 🚨 Error Handling

- [ ] Network error shows user-friendly message
- [ ] API error shows user-friendly message
- [ ] File upload error shows clear message
- [ ] Document processing error logged and reported
- [ ] Retry mechanism works for transient errors
- [ ] Error boundary catches React errors
- [ ] 404 page works
- [ ] 500 page works (if custom error page exists)

## 💰 Cost Optimization

- [ ] Redis caching enabled
- [ ] Cache hit rate > 20% after 1 week
- [ ] Query results cached (1 hour TTL)
- [ ] Batch embedding generation active
- [ ] Unused indexes removed from AI Search
- [ ] Old blob storage files moved to cool tier (if lifecycle policy exists)
- [ ] App Service autoscaling configured
- [ ] OpenAI token usage monitored

## 📈 Analytics

- [ ] Analytics endpoint works (`GET /api/v1/analytics/:companyId`)
- [ ] Total queries counted correctly
- [ ] Total documents counted correctly
- [ ] Average response time calculated
- [ ] Average tokens used tracked
- [ ] User satisfaction calculated (from feedback)
- [ ] Queries per day chart data available
- [ ] Can export analytics data

## 🔐 Security Hardening

- [ ] Secrets not committed to Git (`.env` in `.gitignore`)
- [ ] API keys rotated (at least once for testing)
- [ ] HTTPS only (no HTTP)
- [ ] Security headers present (use https://securityheaders.com)
- [ ] Helmet.js active
- [ ] Content Security Policy configured
- [ ] X-Frame-Options set to DENY
- [ ] X-Content-Type-Options set to nosniff
- [ ] App Service managed identity enabled (optional)
- [ ] Key Vault integration working (optional)
- [ ] WAF configured (optional, Azure Front Door)

## 🎉 Go-Live Checklist

- [ ] All above items checked ✅
- [ ] Backup strategy defined
- [ ] Disaster recovery plan documented
- [ ] Support contacts shared with team
- [ ] Monitoring alerts configured
- [ ] Runbook created for common issues
- [ ] User documentation published
- [ ] Beta testing completed (if applicable)
- [ ] Performance testing completed (if applicable)
- [ ] Security audit completed (if applicable)
- [ ] Legal/compliance review completed (if applicable)
- [ ] Announcement prepared
- [ ] Marketing materials ready (if applicable)
- [ ] Support team trained
- [ ] Go-live date confirmed
- [ ] Rollback plan ready

---

## 📝 Post-Launch Monitoring (First 24 Hours)

- [ ] Monitor Application Insights for errors
- [ ] Check response times < 3s
- [ ] Verify no increase in error rate
- [ ] Monitor Azure costs (should be < $15/day)
- [ ] Check user feedback (if any)
- [ ] Respond to support tickets (if any)
- [ ] Verify autoscaling triggered correctly (if load increases)
- [ ] Check database performance
- [ ] Monitor API rate limits

---

## 🎯 Success Criteria

✅ **Deployment Successful** if:
- All functional tests pass ✅
- No critical errors in logs
- Response time < 3 seconds P95
- Uptime > 99% (after 24 hours)
- Zero data loss
- Users can complete core workflows

---

**Last Updated**: 2026-04-15  
**Version**: 1.0.0

---

**Need Help?**
- Check [GETTING_STARTED.md](docs/GETTING_STARTED.md)
- Review [DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Open an issue on GitHub
