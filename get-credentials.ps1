# =========================================
# Azure Credentials Retrieval Script
# =========================================
# This script helps you retrieve all Azure credentials needed for .env file
# Run this script in PowerShell after logging into your Azure account

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Azure RAG Chatbot - Credentials Retrieval" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Azure CLI is installed
try {
    $azVersion = az version | ConvertFrom-Json
    Write-Host "✓ Azure CLI is installed (version $($azVersion.'azure-cli'))" -ForegroundColor Green
} catch {
    Write-Host "✗ Azure CLI is not installed" -ForegroundColor Red
    Write-Host "Install from: https://aka.ms/installazurecliwindows" -ForegroundColor Yellow
    exit 1
}

# Check if logged in
Write-Host ""
Write-Host "Checking Azure login status..." -ForegroundColor Yellow
$account = az account show 2>$null | ConvertFrom-Json

if (-not $account) {
    Write-Host "You are not logged in to Azure" -ForegroundColor Red
    Write-Host "Logging in now..." -ForegroundColor Yellow
    az login
    $account = az account show | ConvertFrom-Json
}

Write-Host "✓ Logged in as: $($account.user.name)" -ForegroundColor Green
Write-Host "✓ Subscription: $($account.name)" -ForegroundColor Green
Write-Host ""

# Variables
$resourceGroup = "rg-rag-chatbot-prod"
$searchService = "rag-chatbot-openai"
$storageAccount = "ragstudentstorage"
$docIntelService = "rag-student-doc-intel"
$appInsights = "rag-student-logs"
$cosmosDb = "rag-chatbot-student"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Retrieving Credentials..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Azure AI Search API Key
Write-Host "1. Azure AI Search API Key..." -ForegroundColor Yellow
try {
    $searchKey = az search admin-key show `
        --service-name $searchService `
        --resource-group $resourceGroup `
        --query "primaryKey" `
        --output tsv 2>$null

    if ($searchKey) {
        Write-Host "   ✓ Retrieved" -ForegroundColor Green
        $env:AZURE_SEARCH_API_KEY = $searchKey
    } else {
        Write-Host "   ✗ Failed to retrieve" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# 2. Azure Storage Connection String
Write-Host "2. Azure Storage Connection String..." -ForegroundColor Yellow
try {
    $storageConnStr = az storage account show-connection-string `
        --name $storageAccount `
        --resource-group $resourceGroup `
        --output tsv 2>$null

    if ($storageConnStr) {
        Write-Host "   ✓ Retrieved" -ForegroundColor Green
        $env:AZURE_STORAGE_CONNECTION_STRING = $storageConnStr
    } else {
        Write-Host "   ✗ Failed to retrieve" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# 3. Document Intelligence Key
Write-Host "3. Document Intelligence API Key..." -ForegroundColor Yellow
try {
    $docIntelKey = az cognitiveservices account keys list `
        --name $docIntelService `
        --resource-group $resourceGroup `
        --query "key1" `
        --output tsv 2>$null

    if ($docIntelKey) {
        Write-Host "   ✓ Retrieved" -ForegroundColor Green
        $env:AZURE_DOC_INTELLIGENCE_API_KEY = $docIntelKey
    } else {
        Write-Host "   ✗ Failed to retrieve" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# 4. Application Insights Key
Write-Host "4. Application Insights Instrumentation Key..." -ForegroundColor Yellow
try {
    $appInsightsKey = az monitor app-insights component show `
        --app $appInsights `
        --resource-group $resourceGroup `
        --query "instrumentationKey" `
        --output tsv 2>$null

    if ($appInsightsKey) {
        Write-Host "   ✓ Retrieved" -ForegroundColor Green
        $env:APPINSIGHTS_INSTRUMENTATIONKEY = $appInsightsKey
    } else {
        Write-Host "   ✗ Failed to retrieve" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# 5. Cosmos DB Connection String
Write-Host "5. Cosmos DB MongoDB Connection String..." -ForegroundColor Yellow
Write-Host "   ⓘ You need to manually get this from Azure Portal" -ForegroundColor Cyan
Write-Host "   ⓘ Go to: Cosmos DB → Connection strings" -ForegroundColor Cyan
Write-Host "   ⓘ Replace <password> with your actual password" -ForegroundColor Cyan

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Credentials Retrieved!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Display credentials
Write-Host "Copy these values to your .env file:" -ForegroundColor Green
Write-Host ""
Write-Host "# Azure AI Search" -ForegroundColor Gray
Write-Host "AZURE_SEARCH_ENDPOINT=https://$searchService.search.windows.net"
if ($env:AZURE_SEARCH_API_KEY) {
    Write-Host "AZURE_SEARCH_API_KEY=$($env:AZURE_SEARCH_API_KEY)"
}
Write-Host ""

Write-Host "# Azure Blob Storage" -ForegroundColor Gray
if ($env:AZURE_STORAGE_CONNECTION_STRING) {
    Write-Host "AZURE_STORAGE_CONNECTION_STRING=$($env:AZURE_STORAGE_CONNECTION_STRING)"
}
Write-Host "AZURE_STORAGE_CONTAINER_NAME=documents"
Write-Host ""

Write-Host "# Azure Document Intelligence" -ForegroundColor Gray
Write-Host "AZURE_DOC_INTELLIGENCE_ENDPOINT=https://$docIntelService.cognitiveservices.azure.com/"
if ($env:AZURE_DOC_INTELLIGENCE_API_KEY) {
    Write-Host "AZURE_DOC_INTELLIGENCE_API_KEY=$($env:AZURE_DOC_INTELLIGENCE_API_KEY)"
}
Write-Host ""

Write-Host "# Application Insights" -ForegroundColor Gray
if ($env:APPINSIGHTS_INSTRUMENTATIONKEY) {
    Write-Host "APPINSIGHTS_INSTRUMENTATIONKEY=$($env:APPINSIGHTS_INSTRUMENTATIONKEY)"
}
Write-Host ""

Write-Host "# MongoDB (Cosmos DB) - GET MANUALLY" -ForegroundColor Gray
Write-Host "MONGODB_URI=mongodb://dheerajprajapat561:<YOUR_PASSWORD>@rag-chatbot-student.mongocluster.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000"
Write-Host ""

Write-Host "# Redis (Upstash) - GET MANUALLY" -ForegroundColor Gray
Write-Host "REDIS_URL=redis://default:<YOUR_PASSWORD>@pleasing-owl-75323.upstash.io:6379"
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "1. Copy the values above to your .env file" -ForegroundColor White
Write-Host "2. Get MongoDB password from Azure Portal → Cosmos DB → Connection strings" -ForegroundColor White
Write-Host "3. Get Redis password from Upstash dashboard" -ForegroundColor White
Write-Host "4. Create Azure OpenAI in personal account (see CREDENTIALS_GUIDE.md)" -ForegroundColor White
Write-Host ""

# Optionally write to file
$writeToFile = Read-Host "Would you like to save credentials to a file? (y/n)"
if ($writeToFile -eq 'y' -or $writeToFile -eq 'Y') {
    $outputFile = Join-Path $PSScriptRoot "retrieved-credentials.txt"
    
    @"
# Azure RAG Chatbot - Retrieved Credentials
# Generated on: $(Get-Date)
# ========================================

# Azure AI Search
AZURE_SEARCH_ENDPOINT=https://$searchService.search.windows.net
AZURE_SEARCH_API_KEY=$($env:AZURE_SEARCH_API_KEY)

# Azure Blob Storage
AZURE_STORAGE_CONNECTION_STRING=$($env:AZURE_STORAGE_CONNECTION_STRING)
AZURE_STORAGE_CONTAINER_NAME=documents

# Azure Document Intelligence
AZURE_DOC_INTELLIGENCE_ENDPOINT=https://$docIntelService.cognitiveservices.azure.com/
AZURE_DOC_INTELLIGENCE_API_KEY=$($env:AZURE_DOC_INTELLIGENCE_API_KEY)

# Application Insights
APPINSIGHTS_INSTRUMENTATIONKEY=$($env:APPINSIGHTS_INSTRUMENTATIONKEY)

# MongoDB (Cosmos DB) - ADD YOUR PASSWORD
MONGODB_URI=mongodb://dheerajprajapat561:<YOUR_PASSWORD>@rag-chatbot-student.mongocluster.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000

# Redis (Upstash) - ADD YOUR PASSWORD
REDIS_URL=redis://default:<YOUR_PASSWORD>@pleasing-owl-75323.upstash.io:6379

# Azure OpenAI - CREATE IN PERSONAL ACCOUNT
AZURE_OPENAI_ENDPOINT=<TO_BE_CREATED>
AZURE_OPENAI_API_KEY=<TO_BE_CREATED>
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-3-large
AZURE_OPENAI_API_VERSION=2024-02-15-preview

# Application Config
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:3000
"@ | Out-File -FilePath $outputFile -Encoding UTF8

    Write-Host "✓ Credentials saved to: $outputFile" -ForegroundColor Green
    Write-Host "⚠ Remember to DELETE this file after copying to .env!" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Done! 🎉" -ForegroundColor Green
