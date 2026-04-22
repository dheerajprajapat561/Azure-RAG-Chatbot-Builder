# 📦 Deployment Guide - Production Deployment

## Architecture Overview

```
┌─────────────────┐         ┌──────────────────┐
│   Vercel        │         │   Azure          │
│   (Frontend)    │ ─────>  │   App Service    │
│   Next.js       │         │   (Backend API)  │
└─────────────────┘         └──────────────────┘
                                     │
                    ┌────────────────┼────────────────┐
                    │                │                │
             ┌──────▼──────┐  ┌─────▼─────┐  ┌──────▼──────┐
             │  Azure      │  │  Azure    │  │  MongoDB    │
             │  OpenAI     │  │  Storage  │  │  Atlas      │
             └─────────────┘  └───────────┘  └─────────────┘
```

## Prerequisites

- [ ] Azure subscription with sufficient quota
- [ ] Vercel account (free tier works)
- [ ] MongoDB Atlas account (free tier works)
- [ ] Domain name (optional, for custom URLs)
- [ ] GitHub account (for CI/CD)

## Phase 1: Azure Infrastructure Deployment

### Step 1: Prepare Azure Subscription

```powershell
# Login to Azure
az login

# Set subscription
az account set --subscription "YOUR_SUBSCRIPTION_ID"

# Verify
az account show
```

### Step 2: Deploy Azure Resources

```powershell
# Navigate to infrastructure folder
cd azure/infrastructure

# Run automated deployment
./deploy.ps1
```

This will create:
- ✅ Azure OpenAI (GPT-4o + Embeddings)
- ✅ Azure AI Search (Standard tier)
- ✅ Azure Blob Storage
- ✅ Azure Document Intelligence
- ✅ App Service Plan (P1v3)
- ✅ App Service (Backend)
- ✅ Application Insights
- ✅ Key Vault

**Expected Time**: 10-15 minutes

### Step 3: Configure Secrets

```powershell
# Get resource outputs
$deployment = az deployment group show `
  --resource-group rg-rag-chatbot-prod `
  --name main `
  --query properties.outputs

# Add secrets to Key Vault
az keyvault secret set `
  --vault-name rag-chatbot-prod-kv `
  --name "OpenAI-ApiKey" `
  --value "YOUR_OPENAI_KEY"
```

## Phase 2: Database Setup

### MongoDB Atlas

1. **Create Cluster**:
   - Go to [MongoDB Atlas](https://cloud.mongodb.com/)
   - Create a free M0 cluster
   - Region: Same as Azure (e.g., East US)
   - Cluster name: `rag-chatbot-prod`

2. **Configure Network Access**:
   - Add your Azure App Service IP
   - Or allow from anywhere (0.0.0.0/0) for simplicity

3. **Create Database User**:
   ```
   Username: ragchatbot
   Password: <generate strong password>
   Role: Atlas Admin
   ```

4. **Get Connection String**:
   ```
   mongodb+srv://ragchatbot:<password>@rag-chatbot-prod.xxxxx.mongodb.net/rag-chatbot?retryWrites=true&w=majority
   ```

### Redis (Azure Cache for Redis - Optional)

```powershell
az redis create `
  --name rag-chatbot-redis `
  --resource-group rg-rag-chatbot-prod `
  --location eastus `
  --sku Basic `
  --vm-size c0
```

## Phase 3: Backend Deployment

### Option A: Azure App Service (Recommended)

```powershell
# Build backend
cd apps/api
pnpm build

# Create deployment package
Compress-Archive -Path dist,package.json,node_modules -DestinationPath deploy.zip

# Deploy
az webapp deployment source config-zip `
  --resource-group rg-rag-chatbot-prod `
  --name rag-chatbot-prod-api `
  --src deploy.zip
```

### Option B: Docker Container

```powershell
# Build Docker image
docker build -t ragchatbot-api:latest -f apps/api/Dockerfile .

# Push to Azure Container Registry
az acr login --name ragchatbotacr
docker tag ragchatbot-api:latest ragchatbotacr.azurecr.io/api:latest
docker push ragchatbotacr.azurecr.io/api:latest

# Deploy to App Service
az webapp config container set `
  --name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod `
  --docker-custom-image-name ragchatbotacr.azurecr.io/api:latest
```

### Configure Environment Variables

```powershell
az webapp config appsettings set `
  --resource-group rg-rag-chatbot-prod `
  --name rag-chatbot-prod-api `
  --settings `
    NODE_ENV=production `
    MONGODB_URI="mongodb+srv://..." `
    REDIS_URL="redis://..." `
    AZURE_OPENAI_ENDPOINT="https://..." `
    AZURE_OPENAI_API_KEY="@Microsoft.KeyVault(SecretUri=...)"
```

### Verify Deployment

```powershell
# Check health endpoint
curl https://rag-chatbot-prod-api.azurewebsites.net/health

# Expected response:
# {
#   "status": "healthy",
#   "timestamp": "2026-04-15T...",
#   "environment": "production"
# }
```

## Phase 4: Frontend Deployment (Vercel)

### Step 1: Install Vercel CLI

```powershell
npm install -g vercel
```

### Step 2: Configure Project

```powershell
cd apps/web

# Login
vercel login

# Link project
vercel link
```

### Step 3: Set Environment Variables

In Vercel Dashboard:
- `NEXT_PUBLIC_API_URL` = `https://rag-chatbot-prod-api.azurewebsites.net/api/v1`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` = `pk_live_...`
- `CLERK_SECRET_KEY` = `sk_live_...`

Or via CLI:

```powershell
vercel env add NEXT_PUBLIC_API_URL
# Enter: https://rag-chatbot-prod-api.azurewebsites.net/api/v1

vercel env add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
# Enter: pk_live_...
```

### Step 4: Deploy

```powershell
# Production deployment
vercel --prod
```

**Result**: Your app is live at `https://your-project.vercel.app`

## Phase 5: Custom Domain Setup

### Backend (Azure)

```powershell
# Add custom domain
az webapp config hostname add `
  --webapp-name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod `
  --hostname api.yourdomain.com

# Configure SSL
az webapp config ssl bind `
  --certificate-thumbprint <thumbprint> `
  --ssl-type SNI `
  --name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod
```

### Frontend (Vercel)

```powershell
# Add domain in Vercel dashboard
vercel domains add yourdomain.com
```

Then add DNS records:
```
A     @       76.76.21.21
CNAME www     cname.vercel-dns.com
```

## Phase 6: CI/CD Setup

### GitHub Actions

1. **Add Secrets** to GitHub repository:
   - `AZURE_WEBAPP_PUBLISH_PROFILE` (download from Azure Portal)
   - `VERCEL_TOKEN` (from Vercel account settings)
   - `VERCEL_ORG_ID` (from Vercel project settings)
   - `VERCEL_PROJECT_ID` (from Vercel project settings)

2. **Push to main branch**:
```powershell
git add .
git commit -m "feat: production deployment"
git push origin main
```

GitHub Actions will automatically:
- Run tests
- Build backend and frontend
- Deploy to Azure App Service
- Deploy to Vercel

## Phase 7: Monitoring & Alerts

### Application Insights

```powershell
# Enable App Insights
az monitor app-insights component create `
  --app rag-chatbot-insights `
  --location eastus `
  --resource-group rg-rag-chatbot-prod `
  --application-type web
```

### Set Up Alerts

```powershell
# Alert for high error rate
az monitor metrics alert create `
  --name high-error-rate `
  --resource-group rg-rag-chatbot-prod `
  --scopes /subscriptions/.../rag-chatbot-prod-api `
  --condition "avg requests/failed > 10" `
  --window-size 5m `
  --evaluation-frequency 1m
```

## Phase 8: Security Hardening

### Enable HTTPS Only

```powershell
az webapp update `
  --name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod `
  --https-only true
```

### Configure CORS

```powershell
az webapp cors add `
  --name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod `
  --allowed-origins https://yourdomain.com
```

### Enable Managed Identity

```powershell
az webapp identity assign `
  --name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod
```

## Phase 9: Cost Optimization

### Set Budget Alerts

```powershell
az consumption budget create `
  --budget-name rag-chatbot-budget `
  --amount 100 `
  --time-grain Monthly `
  --resource-group rg-rag-chatbot-prod
```

### Enable Autoscaling

```powershell
az monitor autoscale create `
  --resource-group rg-rag-chatbot-prod `
  --resource rag-chatbot-prod-api `
  --min-count 1 `
  --max-count 3 `
  --count 1
```

## Verification Checklist

- [ ] Backend health check returns 200
- [ ] Frontend loads without errors
- [ ] Can create a company
- [ ] Can upload a document
- [ ] Document processing completes
- [ ] Can ask questions and get answers
- [ ] Sources are displayed correctly
- [ ] Real-time chat works (Socket.io)
- [ ] Analytics dashboard shows data
- [ ] Mobile responsive design works
- [ ] HTTPS enforced on all endpoints
- [ ] Monitoring alerts are active

## Rollback Procedure

If deployment fails:

```powershell
# Rollback Azure App Service
az webapp deployment slot swap `
  --name rag-chatbot-prod-api `
  --resource-group rg-rag-chatbot-prod `
  --slot staging `
  --action swap

# Rollback Vercel
vercel rollback
```

## Maintenance

### Daily
- [ ] Check Application Insights for errors
- [ ] Monitor cost usage

### Weekly
- [ ] Review query latency metrics
- [ ] Check document processing success rate
- [ ] Update dependencies with `pnpm update`

### Monthly
- [ ] Review and rotate API keys
- [ ] Audit user access logs
- [ ] Optimize Azure AI Search index

## Support

If you encounter issues:

1. Check logs: `az webapp log tail --name rag-chatbot-prod-api --resource-group rg-rag-chatbot-prod`
2. Review Application Insights
3. Open GitHub issue
4. Contact: support@yourdomain.com

---

**Deployment Complete! 🎉**

Your RAG Chatbot Builder is now live in production.
