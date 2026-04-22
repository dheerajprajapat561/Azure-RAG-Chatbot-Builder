# 🚀 Quick Start Guide - Azure RAG Chatbot Builder

## Prerequisites

Before you begin, ensure you have:

- ✅ **Node.js 20+** installed
- ✅ **pnpm 9+** package manager
- ✅ **Docker Desktop** (for local development)
- ✅ **Azure Subscription** (with permissions to create resources)
- ✅ **Azure CLI** installed and configured
- ✅ **Git** for version control

## 📦 Installation

### 1. Clone the Repository

```powershell
git clone <your-repo-url>
cd Document_bot
```

### 2. Install Dependencies

```powershell
pnpm install
```

### 3. Set Up Environment Variables

Copy the example environment file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with your configuration.

## 🔧 Azure Setup

### Option A: Automated Deployment (Recommended)

```powershell
cd azure/infrastructure
./deploy.ps1
```

This script will:
1. Create an Azure Resource Group
2. Deploy all required Azure services
3. Generate a `.env.azure` file with endpoints
4. Display next steps

### Option B: Manual Setup

1. **Create Azure OpenAI**:
```powershell
az cognitiveservices account create \
  --name rag-chatbot-openai \
  --resource-group rg-rag-chatbot \
  --kind OpenAI \
  --sku S0 \
  --location eastus
```

2. **Deploy Models**:
```powershell
# Deploy GPT-4o
az cognitiveservices account deployment create \
  --name rag-chatbot-openai \
  --resource-group rg-rag-chatbot \
  --deployment-name gpt-4o \
  --model-name gpt-4o \
  --model-version "2024-05-13" \
  --model-format OpenAI \
  --sku-capacity 50 \
  --sku-name "Standard"

# Deploy Embeddings
az cognitiveservices account deployment create \
  --name rag-chatbot-openai \
  --resource-group rg-rag-chatbot \
  --deployment-name text-embedding-3-large \
  --model-name text-embedding-3-large \
  --model-version "1" \
  --model-format OpenAI \
  --sku-capacity 100 \
  --sku-name "Standard"
```

3. **Create AI Search**:
```powershell
az search service create \
  --name rag-chatbot-search \
  --resource-group rg-rag-chatbot \
  --sku standard \
  --location eastus
```

4. **Create Storage Account**:
```powershell
az storage account create \
  --name ragchatbotstorage \
  --resource-group rg-rag-chatbot \
  --location eastus \
  --sku Standard_LRS
```

5. **Create Blob Container**:
```powershell
az storage container create \
  --name documents \
  --account-name ragchatbotstorage
```

### Get API Keys

```powershell
# OpenAI Key
az cognitiveservices account keys list \
  --name rag-chatbot-openai \
  --resource-group rg-rag-chatbot

# Search Key
az search admin-key show \
  --service-name rag-chatbot-search \
  --resource-group rg-rag-chatbot

# Storage Key
az storage account keys list \
  --name ragchatbotstorage \
  --resource-group rg-rag-chatbot
```

Update your `.env` file with these keys.

## 🖥️ Local Development

### Start Infrastructure (MongoDB + Redis)

```powershell
docker-compose up -d
```

### Start Development Servers

```powershell
# Start all services (Frontend + Backend)
pnpm dev
```

Or start individually:

```powershell
# Backend API only
cd apps/api
pnpm dev

# Frontend only
cd apps/web
pnpm dev
```

### Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health**: http://localhost:5000/health
- **API Docs**: http://localhost:5000/api/v1

## 📚 First Steps

### 1. Create a Company

```powershell
curl -X POST http://localhost:5000/api/v1/companies `
  -H "Content-Type: application/json" `
  -d '{\"name\": \"My Company\", \"ownerId\": \"user123\"}'
```

### 2. Upload a Document

```powershell
curl -X POST http://localhost:5000/api/v1/documents/COMPANY_ID/upload `
  -F "file=@document.pdf" `
  -F "userId=user123"
```

### 3. Ask a Question

```powershell
curl -X POST http://localhost:5000/api/v1/chat/COMPANY_ID/conversations `
  -H "Content-Type: application/json" `
  -d '{\"userId\": \"user123\"}'

# Then send a message
curl -X POST http://localhost:5000/api/v1/chat/COMPANY_ID/messages `
  -H "Content-Type: application/json" `
  -d '{
    \"conversationId\": \"CONVERSATION_ID\",
    \"message\": \"What is this document about?\",
    \"userId\": \"user123\"
  }'
```

## 🧪 Testing

Run tests:

```powershell
pnpm test
```

Run linting:

```powershell
pnpm lint
```

## 📦 Building for Production

```powershell
pnpm build
```

## 🚀 Deployment

### Deploy to Azure

```powershell
# Deploy infrastructure
cd azure/infrastructure
az deployment group create \
  --resource-group rg-rag-chatbot \
  --template-file main.bicep \
  --parameters environment=production

# Deploy backend
cd apps/api
az webapp up \
  --name rag-chatbot-api \
  --resource-group rg-rag-chatbot
```

### Deploy Frontend to Vercel

```powershell
# Install Vercel CLI
npm i -g vercel

# Deploy
cd apps/web
vercel --prod
```

## 🔍 Troubleshooting

### Common Issues

**MongoDB Connection Failed**:
```powershell
# Restart Docker containers
docker-compose down
docker-compose up -d
```

**Azure API Rate Limits**:
- Check your Azure OpenAI quota
- Increase deployment capacity in Azure Portal

**Build Errors**:
```powershell
# Clean and reinstall
pnpm clean
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

## 📖 Next Steps

- Read [Architecture Documentation](./ARCHITECTURE.md)
- Explore [API Reference](./API.md)
- Review [Security Best Practices](./SECURITY.md)
- Set up [Monitoring](./MONITORING.md)

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)
- **Email**: support@your-domain.com

---

**Happy Building! 🎉**
