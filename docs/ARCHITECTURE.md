# 🏗️ Architecture Overview - Azure RAG Chatbot Builder

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          USER LAYER                               │
├─────────────────────────────────────────────────────────────────┤
│  Web Dashboard (Next.js 15)  │  Embeddable Widget  │  Mobile App│
└──────────────────┬───────────────────────────┬──────────────────┘
                   │                           │
                   ▼                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                     API GATEWAY LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│        Express.js Backend + Socket.io (Real-time)                │
│  ┌──────────────┬──────────────┬──────────────┬──────────────┐ │
│  │   Documents  │     Chat     │  Analytics   │    Admin     │ │
│  │   Routes     │   Routes     │   Routes     │   Routes     │ │
│  └──────────────┴──────────────┴──────────────┴──────────────┘ │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SERVICES LAYER                               │
├─────────────────────────────────────────────────────────────────┤
│  ┌───────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │   Document    │  │  RAG Query   │  │   User Auth        │  │
│  │   Processor   │  │  Engine      │  │   (Clerk/Azure AD) │  │
│  └───────────────┘  └──────────────┘  └────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     AZURE AI SERVICES                             │
├─────────────────────────────────────────────────────────────────┤
│  ┌────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │ Azure OpenAI   │  │ Azure AI Search │  │ Document Intel  │ │
│  │ - GPT-4o       │  │ - Vector Store  │  │ - OCR           │ │
│  │ - Embeddings   │  │ - Hybrid Search │  │ - Layout        │ │
│  └────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      DATA LAYER                                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌───────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │   MongoDB     │  │    Redis     │  │  Azure Blob        │  │
│  │   (Metadata)  │  │   (Cache)    │  │  (Documents)       │  │
│  └───────────────┘  └──────────────┘  └────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Frontend Layer

**Next.js 15 Application**
- **App Router**: File-based routing with layouts
- **React Server Components**: For optimal performance
- **TailwindCSS + shadcn/ui**: Modern, accessible UI
- **Real-time Updates**: Socket.io client for live chat
- **State Management**: Zustand for global state
- **API Client**: TanStack Query for data fetching

**Key Pages**:
- `/` - Landing page
- `/dashboard` - Main workspace
- `/dashboard/[companyId]/documents` - Document management
- `/dashboard/[companyId]/chatbot` - Chat interface
- `/dashboard/[companyId]/analytics` - Usage analytics
- `/dashboard/[companyId]/settings` - Configuration

### 2. Backend API

**Express.js + TypeScript**
- **RESTful API**: Standard HTTP endpoints
- **WebSocket**: Socket.io for real-time features
- **Middleware Stack**:
  - Helmet (Security headers)
  - CORS (Cross-origin requests)
  - Rate limiting (DDoS protection)
  - Error handling
  - Request logging

**API Routes**:
```
POST   /api/v1/companies
GET    /api/v1/companies/:id
POST   /api/v1/documents/:companyId/upload
GET    /api/v1/documents/:companyId
POST   /api/v1/chat/:companyId/conversations
POST   /api/v1/chat/:companyId/messages
GET    /api/v1/analytics/:companyId
```

### 3. Document Processing Pipeline

```
┌────────────┐    ┌──────────────┐    ┌────────────┐
│   Upload   │ ─> │ Azure Blob   │ ─> │  Document  │
│   (API)    │    │   Storage    │    │Intelligence│
└────────────┘    └──────────────┘    └─────┬──────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │  Text Extraction │
                                    │  (OCR + Layout)  │
                                    └────────┬─────────┘
                                             │
                                             ▼
                                    ┌──────────────────┐
                                    │ Semantic Chunking│
                                    │ (500-1000 chars) │
                                    └────────┬─────────┘
                                             │
                                             ▼
                                    ┌──────────────────┐
                                    │Generate Embeddings│
                                    │(Azure OpenAI)    │
                                    └────────┬─────────┘
                                             │
                                             ▼
                                    ┌──────────────────┐
                                    │Index to AI Search│
                                    │(Vector + Metadata)│
                                    └──────────────────┘
```

### 4. RAG Query Pipeline

```
User Query
    │
    ▼
┌──────────────────┐
│ Generate Query   │
│ Embedding        │──> Azure OpenAI Embeddings
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Hybrid Search    │
│ (Vector+Keyword) │──> Azure AI Search
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Top-K Retrieval  │
│ (5-10 chunks)    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Context Building │
│ + Prompt Eng.    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Generate Answer  │──> Azure OpenAI GPT-4o
│ (Streaming)      │
└────────┬─────────┘
         │
         ▼
Response with Citations
```

## Data Models

### Company

```typescript
{
  id: string
  name: string
  slug: string
  ownerId: string
  members: [{ userId, role }]
  customInstructions?: string
  tone?: 'professional' | 'friendly'
  temperature?: number
  plan: 'free' | 'pro' | 'enterprise'
  documentCount: number
  queryCount: number
  storageUsedMB: number
}
```

### Document

```typescript
{
  id: string
  companyId: string
  fileName: string
  mimeType: string
  sizeBytes: number
  status: 'processing' | 'ready' | 'error'
  chunkCount: number
  azureBlobUrl: string
  uploadedBy: string
  uploadedAt: Date
  processedAt?: Date
}
```

### Conversation

```typescript
{
  id: string
  companyId: string
  userId?: string
  messages: Message[]
  messageCount: number
  tokensUsed: number
  rating?: number
  createdAt: Date
}
```

## Security Architecture

### Authentication
- **Clerk/Auth0**: User authentication
- **Azure AD B2C**: Enterprise SSO
- **JWT Tokens**: Stateless auth

### Authorization
- **RBAC**: Role-based access control
- **Row-Level Security**: Company data isolation
- **API Keys**: For widget embedding

### Data Protection
- **TLS 1.2+**: All network traffic encrypted
- **Azure Private Endpoints**: Network isolation
- **Encryption at Rest**: Azure Storage encryption
- **PII Detection**: Automatic scrubbing

## Scalability Patterns

### Horizontal Scaling
- **Stateless API**: Can scale to N instances
- **Shared Redis**: Session/cache store
- **Load Balancing**: Azure App Service built-in

### Caching Strategy
```
┌──────────────────────────────────────┐
│        Cache Hierarchy               │
├──────────────────────────────────────┤
│ 1. Browser Cache (Static assets)    │
│ 2. CDN Cache (Vercel Edge)          │
│ 3. Redis Cache (Query results)      │
│ 4. Azure AI Search (Indexed docs)   │
└──────────────────────────────────────┘
```

### Async Processing
- Background jobs for document processing
- Queue-based architecture (future: Azure Service Bus)
- Event-driven notifications (Socket.io)

## Monitoring & Observability

### Metrics
- **Azure Application Insights**: APM
- **Custom Metrics**:
  - Document processing time
  - Query latency (P50, P95, P99)
  - Token usage & costs
  - Error rates

### Logging
- **Winston**: Structured logging
- **Azure Log Analytics**: Centralized logs
- **Severity Levels**: Error, Warn, Info, Debug

### Alerting
- High error rates
- Slow query performance (>2s)
- Cost thresholds exceeded

## Cost Optimization

### Token Usage
- Caching frequent queries (Redis, 1hr TTL)
- Optimal chunk sizes (reduce embedding calls)
- Temperature settings (deterministic responses)

### Storage
- Lifecycle policies (move old docs to Cool tier)
- Compression for text documents
- Deduplication checks

### Compute
- Auto-scaling App Service
- Scheduled scaling (lower at night)
- Reserved instances for production

---

**For detailed implementation guides, see**:
- [API Reference](./API.md)
- [Database Schema](./DATABASE.md)
- [Deployment Guide](./DEPLOYMENT.md)
