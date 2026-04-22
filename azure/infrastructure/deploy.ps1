# ============================================================================
# AZURE DEPLOYMENT SCRIPT
# Quick deployment of all Azure resources
# ============================================================================

# Configuration
$RESOURCE_GROUP = "rg-rag-chatbot-prod"
$LOCATION = "eastus"
$ENVIRONMENT = "production"

Write-Host "🚀 Starting Azure RAG Chatbot Infrastructure Deployment" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Create Resource Group
Write-Host "`n📦 Creating Resource Group..." -ForegroundColor Yellow
az group create `
  --name $RESOURCE_GROUP `
  --location $LOCATION

# Deploy Infrastructure
Write-Host "`n🏗️  Deploying Azure Infrastructure (this may take 10-15 minutes)..." -ForegroundColor Yellow
az deployment group create `
  --resource-group $RESOURCE_GROUP `
  --template-file main.bicep `
  --parameters environment=$ENVIRONMENT

# Get Outputs
Write-Host "`n✅ Deployment Complete! Getting resource details..." -ForegroundColor Green

$outputs = az deployment group show `
  --resource-group $RESOURCE_GROUP `
  --name main `
  --query properties.outputs `
  --output json | ConvertFrom-Json

# Display Configuration
Write-Host "`n📋 Resource Configuration:" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Azure OpenAI Endpoint: $($outputs.openAIEndpoint.value)" -ForegroundColor White
Write-Host "Search Service: $($outputs.searchServiceName.value)" -ForegroundColor White
Write-Host "Storage Account: $($outputs.storageAccountName.value)" -ForegroundColor White
Write-Host "App Service URL: https://$($outputs.appServiceUrl.value)" -ForegroundColor White
Write-Host "Key Vault: $($outputs.keyVaultName.value)" -ForegroundColor White

# Create .env file
Write-Host "`n📄 Creating .env file..." -ForegroundColor Yellow
$envContent = @"
# Azure Configuration (Auto-generated)
AZURE_OPENAI_ENDPOINT=$($outputs.openAIEndpoint.value)
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-3-large
AZURE_SEARCH_ENDPOINT=https://$($outputs.searchServiceName.value).search.windows.net
AZURE_STORAGE_ACCOUNT_NAME=$($outputs.storageAccountName.value)
AZURE_APPLICATION_INSIGHTS_CONNECTION_STRING=$($outputs.appInsightsConnectionString.value)

# Get API keys manually from Azure Portal
"@

Set-Content -Path "../../.env.azure" -Value $envContent

Write-Host "`n✅ Deployment Complete!" -ForegroundColor Green
Write-Host "`n📝 Next Steps:" -ForegroundColor Cyan
Write-Host "1. Add API keys to .env.azure from Azure Portal" -ForegroundColor White
Write-Host "2. Run 'pnpm install' to install dependencies" -ForegroundColor White
Write-Host "3. Run 'pnpm dev' to start development servers" -ForegroundColor White
Write-Host "4. Deploy to production: 'pnpm azure:deploy'" -ForegroundColor White
