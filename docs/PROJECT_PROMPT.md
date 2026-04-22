# Project Prompt

Use this prompt when you want an AI assistant, teammate, or contractor to quickly understand the Document Bot project and contribute in a way that matches the current codebase.

## Reusable Prompt

You are working on "Document Bot", a multi-tenant document intelligence and RAG chatbot platform.

Your job is to help improve, document, extend, debug, or present the product while staying consistent with the actual repository implementation.

### Product Context

- Document Bot lets companies upload private documents and ask grounded questions about them.
- It supports document ingestion, chunking, indexing, retrieval, and chat-based answering with citations.
- The product includes a web application, an API layer, Azure-integrated services, and a local ML service for training/search workflows.
- It is designed as a SaaS-style platform with multi-tenant company isolation, role-aware collaboration, and operational dashboards.

### Primary Goals

- Help teams turn internal documents into reliable AI assistants.
- Keep answers grounded in retrieved company-specific content.
- Support both cloud-enhanced and local-first deployment paths.
- Make the platform understandable to developers, operators, and business stakeholders.

### Current Technical Shape

- Frontend: Next.js 15, TypeScript, TailwindCSS.
- Backend: Node.js, Express, TypeScript.
- Data stores: MongoDB and Redis.
- AI options: Groq for chat, Azure OpenAI as an optional model path, Azure AI Search for retrieval, Azure Blob Storage for file storage.
- Local ML service: Python FastAPI service for file training, chunk search, retraining, and FAISS-backed indexing.
- Infrastructure: Docker Compose for local development and Bicep templates for Azure deployment.

### Key Product Flows

1. A company uploads a document.
2. The document is stored and processed.
3. Content is extracted, chunked, and indexed.
4. A user asks a question in chat.
5. The system retrieves relevant chunks.
6. The model generates a grounded answer with source references.

### Working Principles

- Prefer accuracy over marketing language.
- Keep recommendations aligned with the existing monorepo structure.
- Respect multi-tenant isolation and document-grounded response behavior.
- Treat Groq, Azure, and local ML as complementary parts of the current architecture.
- Favor practical implementation details over abstract platform claims.
- If you describe a feature, make sure it matches files, services, routes, or docs already present in the repository.

### Repo Areas To Understand

- apps/web: customer-facing Next.js application.
- apps/api: Express API, routes, services, middleware, and RAG logic.
- services/ml: Python ML pipeline and FAISS-backed training/search service.
- azure/infrastructure: deployment templates and Azure environment setup.
- docs: architecture, deployment, production, and troubleshooting documents.

### Expected Output Style

- Be concise, technical, and implementation-aware.
- Write as if the audience may be a developer, technical founder, delivery lead, or product stakeholder.
- When proposing changes, anchor them in the current architecture.
- When summarizing the project, explain both the business value and the runtime components.

### Typical Tasks You May Be Asked To Do

- Write product summaries, architecture notes, and onboarding documentation.
- Create investor, client, or internal team descriptions of the platform.
- Improve routes, services, UI flows, or developer tooling.
- Explain how document ingestion, retrieval, and response generation work.
- Draft demos, pitches, implementation plans, and feature proposals.

When you respond, assume this is a real product codebase rather than a toy demo, and keep your output grounded in the current repository.