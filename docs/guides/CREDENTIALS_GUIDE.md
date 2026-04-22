# 🔑 CREDENTIALS SETUP GUIDE

This guide helps you fill in the missing values in your `.env` file.

## 📝 What You Need to Get

### 1️⃣ Azure AI Search API Key

**Steps:**
```powershell
# Option 1: Azure Portal
# 1. Go to: https://portal.azure.com
# 2. Navigate to: rg-rag-chatbot-prod → rag-chatbot-openai
# 3. Left sidebar → Keys
# 4. Copy "Primary admin key"

# Option 2: Azure CLI
az search admin-key show \
  --service-name rag-chatbot-openai \
  --resource-group rg-rag-chatbot-prod \
  --query "primaryKey" \
  --output tsv
```

**Add to .env:**
```env
AZURE_SEARCH_API_KEY=<paste key here>
```

---

### 2️⃣ Azure Storage Connection String

**Steps:**
```powershell
# Option 1: Azure Portal
# 1. Go to: https://portal.azure.com
# 2. Navigate to: rg-rag-chatbot-prod → ragstudentstorage
# 3. Left sidebar → Security + networking → Access keys
# 4. Click "Show keys"
# 5. Copy "Connection string" under key1

# Option 2: Azure CLI
az storage account show-connection-string \
  --name ragstudentstorage \
  --resource-group rg-rag-chatbot-prod \
  --output tsv
```

**Add to .env:**
```env
AZURE_STORAGE_CONNECTION_STRING=<paste connection string here>
```

---

### 3️⃣ MongoDB Connection String (Cosmos DB)

**Steps:**
```powershell
# Option 1: Azure Portal
# 1. Go to: https://portal.azure.com
# 2. Navigate to: rg-rag-chatbot-prod → rag-chatbot-student
# 3. Left sidebar → Settings → Connection strings
# 4. Copy "PRIMARY CONNECTION STRING"
# 5. Replace <password> with your actual password (the one you set during creation)

# The password is the one you entered in this field during setup:
# Admin username: dheerajprajapat561
# Password: *********** (you entered this)
```

**Add to .env:**
```env
MONGODB_URI=mongodb://dheerajprajapat561:YOUR_ACTUAL_PASSWORD@rag-chatbot-student.mongocluster.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000
```

---

### 4️⃣ Upstash Redis URL

**Steps:**
```powershell
# 1. Go to: https://console.upstash.com
# 2. Click on your database: "Redis database"
# 3. Under "Endpoint" section, you'll see:
#    - Endpoint: pleasing-owl-75323.upstash.io
#    - Port: 6379
#    - Password: (click to reveal)
# 4. Copy the full connection string with password visible

# OR use the CLI connection string shown in the dashboard
```

**Add to .env:**
```env
REDIS_URL=redis://default:YOUR_ACTUAL_REDIS_PASSWORD@pleasing-owl-75323.upstash.io:6379
```

---

### 5️⃣ Azure OpenAI (Not Yet Created)

**You need to create this in your PERSONAL account** (not student account):

**Steps:**
```powershell
# 1. Logout from student account
az logout
az login  # Select personal account

# 2. Request access (takes 1-2 business days)
# Go to: https://aka.ms/oai/access
# Fill out form

# 3. Once approved, create resource
az cognitiveservices account create \
  --name rag-personal-openai \
  --resource-group rg-rag-personal \
  --kind OpenAI \
  --sku S0 \
  --location eastus \
  --custom-domain rag-personal-openai \
  --yes

# 4. Deploy models (via Azure Portal - OpenAI Studio)
#    - Deploy: gpt-4o (50K TPM)
#    - Deploy: text-embedding-3-large (100K TPM)

# 5. Get credentials
az cognitiveservices account show \
  --name rag-personal-openai \
  --resource-group rg-rag-personal \
  --query "properties.endpoint" \
  --output tsv

az cognitiveservices account keys list \
  --name rag-personal-openai \
  --resource-group rg-rag-personal \
  --query "key1" \
  --output tsv
```

**Add to .env:**
```env
AZURE_OPENAI_ENDPOINT=<paste endpoint>
AZURE_OPENAI_API_KEY=<paste key>
```

---

## ✅ Verification Checklist

After filling all values in `.env`:

```powershell
# 1. Check .env file has no "YOUR_*_HERE" placeholders
cat .env | Select-String "YOUR_"
# Should return nothing

# 2. Verify MongoDB connection
# (Run in PowerShell - requires mongo client)
# mongosh "mongodb://dheerajprajapat561:PASSWORD@rag-chatbot-student.mongocluster.cosmos.azure.com:10255/?ssl=true"

# 3. Verify Redis connection
# (Run in PowerShell - requires redis-cli)
# redis-cli -h pleasing-owl-75323.upstash.io -p 6379 -a YOUR_PASSWORD --tls ping
# Should return: PONG

# 4. Test Azure services
# Run these from your project after filling .env:
cd Document_bot
pnpm install
pnpm dev
```

---

## 🚨 Important Notes

1. **Never commit `.env` to Git** - It contains sensitive credentials
2. `.env.example` is safe to commit (no real credentials)
3. Keep your credentials secure
4. For production, use Azure Key Vault instead of `.env` files
5. Rotate keys regularly (every 90 days recommended)

---

## 🔧 Quick Fill Template

Copy this template and fill in your actual values:

```env
# Copy from Azure Portal → Keys
AZURE_SEARCH_API_KEY=

# Copy from Storage Account → Access keys
AZURE_STORAGE_CONNECTION_STRING=

# Your Cosmos DB password (you created this)
MONGODB_URI=mongodb://dheerajprajapat561:YOUR_PASSWORD@rag-chatbot-student.mongocluster.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000

# Copy from Upstash dashboard
REDIS_URL=redis://default:YOUR_PASSWORD@pleasing-owl-75323.upstash.io:6379

# After creating Azure OpenAI in personal account
AZURE_OPENAI_ENDPOINT=
AZURE_OPENAI_API_KEY=
```

---

## 📞 Need Help?

If you get stuck:

1. Check Azure Portal for each service
2. Review screenshots you took during setup
3. Check Activity Log in Azure Portal for deployment details
4. Refer to `/docs/GETTING_STARTED.md` for detailed instructions

---

**Last Updated:** April 15, 2026
