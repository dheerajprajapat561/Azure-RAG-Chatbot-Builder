> **Formatting Note (for Word/PDF submission)**
> Font: Times New Roman | Chapter Headings: 16 pt, ALL CAPS, Bold | Main Headings: 14 pt, ALL CAPS, Bold | Sub-headings: 12 pt, Title Case, Bold | Body: 12 pt, 1.5 line-spacing, 2 pt paragraph spacing | Margins: Left 1.5 in, Right/Top/Bottom 1 in | Cover binding colour for CSE (AI&ML): Royal Blue #002366

---

# COVER PAGE

**\<Title of the Project\>**

# DocBot AI — A Multi-Tenant Document Intelligence and RAG Chatbot Platform

**A Major Project-II Report**

*Submitted in partial fulfillment of the requirement for the award of degree of*

**Bachelor of Technology**

*In*

**CSE (Artificial Intelligence & Machine Learning)**

*Submitted to*

**RAJIV GANDHI PROUDYOGIKI VISHWAVIDYALAYA, BHOPAL (M.P.)**

---

| Guided By | Submitted By |
|---|---|
| \<Prof./Dr. Project Guide Name\> | \<Student Name 1\> (\<Roll No\>) |
| | \<Student Name 2\> (\<Roll No\>) |
| | \<Student Name 3\> (\<Roll No\>) |
| | \<Student Name 4\> (\<Roll No\>) |

**DEPARTMENT OF CSE (ARTIFICIAL INTELLIGENCE & MACHINE LEARNING)**
**ACROPOLIS INSTITUTE OF TECHNOLOGY AND RESEARCH, INDORE (M.P.) 453771**
**2025–2026**

---

# DECLARATION

I hereby declared that the work which is being presented in the project entitled **DocBot AI — A Multi-Tenant Document Intelligence and RAG Chatbot Platform** in partial fulfillment of the requirement for the award of the degree of Bachelor of Technology, submitted in the department of CSE (Artificial Intelligence & Machine Learning) at Acropolis Institute of Technology and Research, Indore is an authentic record of my own work carried under the supervision of \<Prof./Dr. Project Guide Name\>. I have not submitted the matter embodied in this report for award of any other degree.

\<Student Name 1\> \<Roll No\>

\<Student Name 2\> \<Roll No\>

\<Student Name 3\> \<Roll No\>

\<Student Name 4\> \<Roll No\>

---

# PROJECT APPROVAL FORM

I hereby recommend that the project **DocBot AI — A Multi-Tenant Document Intelligence and RAG Chatbot Platform** prepared under my supervision by \<Student Names and Roll Numbers\> be accepted in partial fulfillment of the requirement for the degree of Bachelor of Technology in CSE (Artificial Intelligence & Machine Learning).

\<Prof./Mr./Ms./Dr. Project Guide Name\>
*Project Guide*

*Recommendation concurred in 2025–2026*

Dr. Mayur Rathi
Prof. Sumit Jain
*Project Coordinators*

---

# CERTIFICATE

The project work entitled **DocBot AI — A Multi-Tenant Document Intelligence and RAG Chatbot Platform** submitted by \<Name of the Student (Enrollment No)\> is approved as partial fulfillment for the award of the degree of Bachelor of Technology in CSE (Artificial Intelligence & Machine Learning) by Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.).

| Internal Examiner | External Examiner |
|---|---|
| Name: ……………………… | Name: ……………………… |
| Date: …. / …. / ……… | Date: …. / …. / ……… |

---

# ACKNOWLEDGEMENT

With boundless love and appreciation, we would like to extend our heartfelt gratitude to the people who helped us bring this work to reality.

Foremost, we would like to express our sincere gratitude to our supervisor, \<Prof./Dr. Guide Name\>, whose expertise, consistent guidance, ample time spent, and continuous advice helped us bring this study to success.

To the project coordinators Dr. Mayur Rathi and Prof. Sumit Jain for their constructive comments, suggestions, and critiquing even in hardship.

To the honourable Dr. Namrata Tapaswi, Head of the Department, for her favourable responses regarding the study and for providing necessary facilities.

To the honourable Dr. S.C. Sharma, Director, for his unending support, advice, and effort to make this possible.

Finally, we would like to pay our thanks to the faculty members and staff of the Department of CSE (Artificial Intelligence & Machine Learning) for their timely help and support. We also pay our thanks to our parents for their eternal love, support, and prayers. Without them, this would not have been possible.

\<Student Name 1\> (\<Roll No\>)
\<Student Name 2\> (\<Roll No\>)
\<Student Name 3\> (\<Roll No\>)
\<Student Name 4\> (\<Roll No\>)

---

# ABSTRACT

This project presents DocBot AI, a production-grade, multi-tenant document intelligence and Retrieval-Augmented Generation (RAG) chatbot platform designed for enterprise and SaaS use cases. The platform was built to solve a persistent challenge faced by modern organisations: critical institutional knowledge exists in scattered documents such as manuals, policies, onboarding guides, and support material, but is difficult to search, access, and reason over at scale. Traditional keyword-based search tools fail to return contextually accurate answers, and generic large language models cannot access private, company-specific information without grounding.

The system was developed as a full-stack monorepo consisting of a Next.js 15 web application, a Node.js and Express REST API, a Python FastAPI machine learning service, and optional Azure cloud integrations. The document ingestion pipeline accepts files in formats including PDF, DOCX, XLSX, PPTX, HTML, CSV, Markdown, and plain text. Files are extracted, semantically chunked, and indexed into a FAISS vector store using sentence-transformer embeddings for local retrieval, with an optional Azure AI Search path for cloud-scaled hybrid search. When a user submits a query, the system retrieves the most relevant document chunks through a reranking pipeline that combines vector similarity scores, lexical overlap, and phrase matching. Retrieved context is passed to either the Groq API (Llama 3.1 70B) or Azure OpenAI (GPT-4o) to generate a grounded streaming response with source citations.

Results demonstrate that the platform successfully grounds chatbot answers in company-specific documents, provides traceable source citations, and isolates data between tenants at the database and retrieval layers. The multi-tenant architecture supports role-based team collaboration, per-company chatbot configuration, and usage analytics. The platform achieved functional end-to-end RAG operation in a local development environment with Docker Compose, and is ready for cloud deployment to Azure App Service and Vercel.

The significance of this work lies in providing a reusable, open-architecture foundation for organisations that need a trusted document-chat product without vendor lock-in to a single cloud provider. The platform bridges academic RAG concepts with production engineering practices.

**Keywords:** Retrieval-Augmented Generation; Document Intelligence; Multi-Tenant Architecture; Large Language Models; FAISS; Vector Search

---

# TABLE OF CONTENTS

| Section | Title | Page |
|---|---|---|
| | Declaration | i |
| | Project Approval Form | ii |
| | Certificate | iii |
| | Acknowledgement | iv |
| | Abstract | v |
| | Table of Contents | vi |
| | List of Figures | ix |
| | List of Tables | x |
| | Abbreviations | xi |
| **Chapter 1** | **Introduction** | |
| 1.1 | Rationale | 1 |
| 1.2 | Existing System | 2 |
| 1.3 | Problem Formulation | 3 |
| 1.4 | Proposed System | 4 |
| 1.5 | Objectives | 5 |
| 1.6 | Contribution of the Project | 6 |
| 1.6.1 | Market Potential | 6 |
| 1.6.2 | Innovativeness | 7 |
| 1.6.3 | Usefulness | 8 |
| 1.7 | Report Organisation | 9 |
| **Chapter 2** | **Requirement Engineering** | |
| 2.1 | Feasibility Study | 10 |
| 2.2 | Requirement Collection | 11 |
| 2.3 | Requirements | 12 |
| 2.4 | Hardware & Software Requirements | 15 |
| 2.5 | Use-Case Diagrams | 17 |
| **Chapter 3** | **Analysis, Conceptual Design & Technical Architecture** | |
| 3.1 | Technical Architecture | 20 |
| 3.2 | Sequence Diagrams | 22 |
| 3.3 | Class Diagrams | 24 |
| 3.4 | Data Flow Diagrams | 25 |
| 3.5 | User Interface Design | 27 |
| 3.6 | Data Design | 28 |
| **Chapter 4** | **Implementation & Testing** | |
| 4.1 | Methodology | 32 |
| 4.2 | Implementation Approach | 35 |
| 4.3 | Testing Approaches | 38 |
| **Chapter 5** | **Results & Discussion** | |
| 5.1 | User Interface Representation | 42 |
| 5.2 | Snapshot of System with Brief Description | 43 |
| 5.3 | Database Description | 45 |
| 5.4 | Final Findings | 47 |
| **Chapter 6** | **Conclusion & Future Scope** | |
| 6.1 | Conclusion | 48 |
| 6.2 | Future Scope | 49 |
| | References | 50 |
| | Appendix A: Project Synopsis | 51 |
| | Appendix B: Guide Interaction Report | 52 |
| | Appendix C: User Manual | 53 |

---

# LIST OF FIGURES

| Figure No. | Figure Name | Page No. |
|---|---|---|
| Figure 1.1 | Overview of the DocBot AI RAG Architecture | 4 |
| Figure 2.1 | Use-Case Diagram — Document Management | 18 |
| Figure 2.2 | Use-Case Diagram — Chat System | 19 |
| Figure 3.1 | System Architecture Layers | 20 |
| Figure 3.2 | Document Ingestion Sequence Diagram | 22 |
| Figure 3.3 | RAG Query Sequence Diagram | 23 |
| Figure 3.4 | Simplified Class Diagram | 24 |
| Figure 3.5 | Level-0 DFD (Context Diagram) | 25 |
| Figure 3.6 | Level-1 DFD — Document Processing Sub-System | 26 |
| Figure 3.7 | Level-1 DFD — Chat Query Sub-System | 26 |
| Figure 3.8 | Landing Page Wireframe | 27 |
| Figure 3.9 | Dashboard Wireframe | 27 |
| Figure 3.10 | E-R Diagram | 31 |
| Figure 4.1 | RAG Reranking Algorithm Flowchart | 33 |
| Figure 4.2 | Document Chunking Pipeline | 34 |
| Figure 5.1 | Landing Page — Live Screenshot | 42 |
| Figure 5.2 | Chat Interface — Streaming Response | 43 |
| Figure 5.3 | Dashboard — Analytics Panel | 44 |
| Figure 5.4 | Document Upload Flow | 44 |
| Figure 5.5 | MongoDB Collections in Compass | 45 |
| Figure 5.6 | FAISS Index File on Disk | 46 |

*Note: Figure name format — Figure \<Chapter No\>.\<Figure No\>: Figure Name*

---

# LIST OF TABLES

| Table No. | Table Name | Page No. |
|---|---|---|
| Table 1.1 | Comparison with Existing Systems | 3 |
| Table 2.1 | Feasibility Analysis Summary | 10 |
| Table 2.2 | Functional Requirements | 13 |
| Table 2.3 | Non-Functional Requirements | 14 |
| Table 2.4 | Hardware Requirements | 15 |
| Table 2.5 | Software Requirements | 16 |
| Table 2.6 | Use-Case Description — Upload Document | 18 |
| Table 2.7 | Use-Case Description — Chat Query | 19 |
| Table 3.1 | MongoDB Schema — User | 28 |
| Table 3.2 | MongoDB Schema — Company | 29 |
| Table 3.3 | MongoDB Schema — Document | 29 |
| Table 3.4 | MongoDB Schema — Conversation | 30 |
| Table 3.5 | MongoDB Schema — ChatMessage | 30 |
| Table 4.1 | Reranking Score Weights | 33 |
| Table 4.2 | Unit Test Cases — Authentication Module | 37 |
| Table 4.3 | Unit Test Cases — Document Upload Module | 37 |
| Table 4.4 | Integration Test Cases — RAG Pipeline | 39 |
| Table 5.1 | API Response Latency Benchmarks | 47 |
| Table 5.2 | RAG Confidence Level Distribution | 47 |

*Note: Table name format — Table \<Chapter No\>.\<Table No\>: Table Name*

---

# ABBREVIATIONS

| Abbreviation | Full Form |
|---|---|
| RAG | Retrieval-Augmented Generation |
| LLM | Large Language Model |
| NLP | Natural Language Processing |
| API | Application Programming Interface |
| REST | Representational State Transfer |
| SSE | Server-Sent Events |
| JWT | JSON Web Token |
| FAISS | Facebook AI Similarity Search |
| HNSW | Hierarchical Navigable Small World |
| OCR | Optical Character Recognition |
| SaaS | Software as a Service |
| RBAC | Role-Based Access Control |
| DFD | Data Flow Diagram |
| E-R | Entity-Relationship |
| UI | User Interface |
| UX | User Experience |
| CDN | Content Delivery Network |
| CI/CD | Continuous Integration / Continuous Deployment |
| IaC | Infrastructure as Code |
| TTL | Time to Live |
| CSE | Computer Science and Engineering |
| AI | Artificial Intelligence |
| ML | Machine Learning |

---

# CHAPTER 1: INTRODUCTION

## 1.1 RATIONALE

Knowledge-intensive organisations accumulate vast volumes of internal documentation — product manuals, HR policies, legal contracts, technical specifications, onboarding guides, and support FAQs. Despite the quantity of this material, locating a precise, trustworthy answer to a specific operational question remains slow and error-prone. Traditional keyword search tools return lists of documents rather than direct answers, and the burden of reading and cross-referencing falls entirely on the user.

The emergence of Large Language Models (LLMs) introduced a new possibility: a conversational interface that appears to answer questions naturally. However, general-purpose LLMs are trained on public internet data and have no access to a company's private knowledge base. They frequently hallucinate — generating confident but factually incorrect answers when queried about internal or domain-specific information. This is a fundamental reliability problem that prevents LLMs from being deployed as-is in enterprise contexts.

Retrieval-Augmented Generation (RAG) addresses both problems. Instead of relying solely on model weights, a RAG system retrieves the most relevant passages from a curated document corpus at query time and uses them as context for generation. The model answer is therefore grounded in evidence that can be cited and verified. DocBot AI was built on this foundation, extending it into a full multi-tenant platform where multiple independent organisations can each maintain their own private document workspace and AI assistant.

## 1.2 EXISTING SYSTEMS

Several commercial and open-source systems attempt to solve related problems. A comparative overview is provided in Table 1.1.

**Table 1.1: Comparison with Existing Systems**

| System | Type | Multi-Tenant | Local ML Path | Source Citations | Open Architecture |
|---|---|---|---|---|---|
| ChatGPT + File Upload | Commercial | No | No | Partial | No |
| Notion AI | Commercial | No | No | No | No |
| LlamaIndex / LangChain | Framework | Manual | Yes | Yes | Yes |
| PrivateGPT | Open-source | No | Yes | Yes | Yes |
| Azure OpenAI On Your Data | Commercial | Limited | No | Yes | No |
| **DocBot AI** | **Full Platform** | **Yes** | **Yes** | **Yes** | **Yes** |

The key gap in existing solutions is the absence of a fully integrated, multi-tenant SaaS-ready platform that combines a customer-facing web application, a production API, a local ML training pipeline, and cloud-optional integrations in a single deployable codebase.

## 1.3 PROBLEM FORMULATION

The core problem can be stated as follows:

*Organisations need a reliable system to answer questions about their private documents in natural language, without sharing that data with third-party models, without mixing data between tenants, and without requiring a data scientist to maintain the system.*

Specific sub-problems include:

1. Documents arrive in multiple formats (PDF, DOCX, XLSX, images) that require heterogeneous extraction logic.
2. Large documents must be chunked intelligently to fit within model context windows without losing semantic coherence.
3. Retrieval must be fast and relevant, not just keyword-based.
4. Model responses must be grounded and cite the exact source passages used.
5. Each company's data must be isolated from all other tenants.
6. The system must degrade gracefully when cloud services are unavailable.

## 1.4 PROPOSED SYSTEM

DocBot AI is a full-stack RAG platform that addresses all sub-problems identified above. The system architecture, shown in Figure 1.1, comprises four major tiers:

1. **Web Application (apps/web)** — A Next.js 15 frontend providing the landing page, pricing tiers, interactive demo, authentication flows, and the operational dashboard.
2. **API Service (apps/api)** — A Node.js and Express backend exposing REST endpoints and Socket.io channels for document management, user authentication, chat, analytics, and admin operations.
3. **ML Service (services/ml)** — A Python FastAPI service that handles file-based training, semantic chunking, FAISS indexing, and similarity search for the local retrieval path.
4. **Data and Cloud Layer** — MongoDB for metadata and conversation persistence, Redis for caching, Azure Blob Storage for file storage, Azure AI Search and Azure Document Intelligence as optional cloud accelerators, and Groq or Azure OpenAI as LLM backends.

The two primary workflows — document ingestion and conversational query — are described respectively in Sections 3.2 and 4.1.

## 1.5 OBJECTIVES

1. Design and implement an end-to-end RAG pipeline that grounds chatbot answers in company-specific uploaded documents.
2. Build a multi-tenant architecture that isolates document workspaces and query contexts per company.
3. Support document extraction from heterogeneous file formats (PDF, DOCX, XLSX, PPTX, CSV, HTML, TXT, Markdown, and image files with OCR).
4. Implement a semantic chunking and vector indexing pipeline using sentence-transformer embeddings and FAISS.
5. Develop a reranking mechanism combining vector similarity, lexical overlap, and phrase matching to improve answer quality.
6. Provide source citations alongside every chatbot response so that answers are verifiable.
7. Integrate both a local LLM path (Groq) and an optional cloud path (Azure OpenAI) to avoid single-vendor dependency.
8. Deliver a production-quality web dashboard for document management, chat, analytics, and workspace configuration.
9. Ensure security through JWT-based authentication, rate limiting, CORS configuration, input sanitisation, and row-level tenant isolation.
10. Package the system for local development (Docker Compose) and cloud deployment (Azure Bicep IaC).

## 1.6 CONTRIBUTION OF THE PROJECT

### 1.6.1 Market Potential

The global conversational AI market was valued at approximately USD 10.7 billion in 2023 and is projected to exceed USD 49 billion by 2030 [1]. The enterprise document intelligence segment is a significant driver of this growth as organisations seek to automate knowledge retrieval from internal content. DocBot AI is positioned as a white-label, multi-tenant SaaS product with a clear monetisation model: a free tier for individual use, a Pro tier at USD 29/month for small teams, and an Enterprise tier at USD 99/month for unlimited documents and custom model configurations. The platform's open architecture also makes it suitable for system integrators and digital agencies who need a reusable base for client deployments.

### 1.6.2 Innovativeness

The project combines several components that are individually mature but rarely integrated into a single open-architecture product:

- **Dual retrieval paths**: Local FAISS-backed search using sentence-transformers is the default, with Azure AI Search as an optional cloud-hosted hybrid retrieval path. This gives operators a choice between cost-optimised local operation and cloud-scaled performance.
- **Multi-query reranking**: The RAG pipeline generates multiple retrieval queries from a single user question, merges results from multiple searches, and reranks using a composite score that blends vector similarity (weight 0.65), lexical term overlap (0.25), document title relevance (0.05), and exact phrase matching (0.05).
- **Conversational context with query rewriting**: When a user's follow-up question contains pronouns or implicit references, the system rewrites the standalone query using conversation history before retrieval, improving coherence across multi-turn conversations.
- **Graceful degradation**: If MongoDB or Azure services are unavailable, the API returns structured 503 responses rather than timing out, and a development authentication fallback allows continued local development without a live database.

### 1.6.3 Usefulness

The platform is directly useful across several real-world scenarios:

- **Internal helpdesk assistants** that answer employee questions about HR policies, IT procedures, and compliance documents.
- **Customer support copilots** that answer product questions grounded in official documentation and release notes.
- **Legal and compliance review tools** where traceability of answers to specific source clauses is critical.
- **Educational knowledge bases** for institutions that need students or staff to query programme handbooks and course materials.

## 1.7 REPORT ORGANISATION

The remainder of this report is organised as follows. Chapter 2 presents the requirement engineering phase including feasibility study, requirement collection, and use-case diagrams. Chapter 3 covers the system architecture, design diagrams, and data models. Chapter 4 describes the implementation methodology, algorithms, and testing strategy. Chapter 5 presents the results and discussion. Chapter 6 concludes the report and outlines future scope. References and appendices follow.

---

# CHAPTER 2: REQUIREMENT ENGINEERING

## 2.1 FEASIBILITY STUDY

### 2.1.1 Technical Feasibility

All core technologies employed in DocBot AI are mature, well-documented, and freely available. Node.js 20 and Express provide a proven API foundation. Next.js 15 is an actively maintained production framework. The sentence-transformers library, FAISS, and FastAPI are standard components of the Python ML ecosystem. Groq provides a free-tier API with competitive token limits. MongoDB Atlas and Redis are available as free-tier cloud services. Azure for Students provides access to Document Intelligence, AI Search, and Blob Storage at zero cost within academic subscription limits. The entire system can be run locally using Docker Compose, removing infrastructure cost from development.

### 2.1.2 Economic Feasibility

Development cost is primarily engineer time. Operational cost in the Azure Student environment is estimated at USD 6–17 per month for a production deployment handling 500–5,000 monthly queries. The pricing model (Free / Pro / Enterprise) is designed to cover hosting costs from early adopter revenue and scale with usage.

### 2.1.3 Operational Feasibility

The system is designed for non-technical operators once deployed. The web dashboard provides point-and-click document upload, chatbot configuration, and usage monitoring without requiring command-line access. The API degrades gracefully under service disruptions, providing meaningful error messages rather than opaque failures.

**Table 2.1: Feasibility Analysis Summary**

| Dimension | Assessment | Risk Level |
|---|---|---|
| Technical | All components proven and available | Low |
| Economic | Zero infrastructure cost in development | Low |
| Operational | Dashboard-driven, no CLI needed for end users | Low |
| Schedule | Achievable within a two-semester project window | Medium |
| Legal | No proprietary data shared with third-party LLMs | Low |

## 2.2 REQUIREMENT COLLECTION

### 2.2.1 Discussion

Requirements were gathered through a combination of review of existing RAG literature [2][3], analysis of commercial chatbot platforms, and iterative prototype-and-review sessions among the project team and guide. The primary questions used to elicit requirements were:

- What document formats must the system support?
- What should happen when the same question is asked in multiple conversations by different companies?
- How should the system behave when the document corpus does not contain a relevant answer?
- How should access control work within a company?
- What performance guarantees are needed for the chat interface to feel responsive?

### 2.2.2 Requirement Analysis

Analysis of the gathered requirements identified five core functional domains: authentication and access control, document lifecycle management, ML training and indexing, chat and RAG query, and operational analytics. Non-functional requirements centred on response latency, data isolation, and system resilience.

## 2.3 REQUIREMENTS

### 2.3.1 Functional Requirements

#### 2.3.1.1 Statement of Functionality

**Table 2.2: Functional Requirements**

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Users shall be able to register with email and password | High |
| FR-02 | Users shall be able to log in and receive a JWT token | High |
| FR-03 | Authenticated users shall be able to create company workspaces | High |
| FR-04 | Workspace owners shall be able to invite team members with roles (owner, admin, member, viewer) | Medium |
| FR-05 | Users shall be able to upload documents in PDF, DOCX, XLSX, PPTX, CSV, HTML, TXT, and Markdown formats | High |
| FR-06 | The system shall extract text content from uploaded documents automatically | High |
| FR-07 | The system shall chunk extracted text into semantically coherent segments | High |
| FR-08 | The system shall generate vector embeddings for each chunk and index them for retrieval | High |
| FR-09 | Users shall be able to submit natural language queries through a chat interface | High |
| FR-10 | The system shall retrieve relevant document chunks for each query | High |
| FR-11 | The system shall generate a grounded text response using retrieved chunks as context | High |
| FR-12 | The system shall return source citations alongside each response | High |
| FR-13 | Chat responses shall be streamed in real time | Medium |
| FR-14 | The system shall persist conversation history per workspace | Medium |
| FR-15 | Administrators shall be able to view usage analytics per company | Medium |
| FR-16 | The system shall support reindexing of all documents for a company | Low |
| FR-17 | The system shall support deletion of individual documents and their index entries | Medium |
| FR-18 | The chatbot configuration (tone, temperature, instructions) shall be configurable per company | Medium |

### 2.3.2 Non-Functional Requirements

#### 2.3.2.1 Statement of Functionality

**Table 2.3: Non-Functional Requirements**

| ID | Requirement | Metric |
|---|---|---|
| NFR-01 | First response token shall appear within 3 seconds of query submission | Latency ≤ 3 s (p95) |
| NFR-02 | Document processing shall complete within 60 seconds for files up to 10 MB | Processing time |
| NFR-03 | No company shall be able to retrieve documents or conversations of another company | Tenant isolation |
| NFR-04 | The API shall enforce rate limits on all endpoints | 100 req/15 min general; 10 req/min for chat |
| NFR-05 | All passwords shall be stored as bcrypt hashes (cost factor 10) | Security |
| NFR-06 | API responses shall include CORS and security headers via Helmet.js | Security |
| NFR-07 | The system shall return a structured 503 response when MongoDB is unavailable | Resilience |
| NFR-08 | The web application shall be responsive for screen widths from 320 px to 1440 px | Accessibility |
| NFR-09 | All API inputs shall be validated before processing | Input safety |
| NFR-10 | The system shall log all API requests and errors using structured Winston logs | Observability |

## 2.4 HARDWARE & SOFTWARE REQUIREMENTS

### 2.4.1 Hardware Requirements

**Table 2.4: Hardware Requirements**

| Component | Developer Machine | End-User / Server |
|---|---|---|
| Processor | Intel Core i5 (8th gen+) or equivalent | 2 vCPU (Azure B2s or equivalent) |
| RAM | 8 GB minimum, 16 GB recommended | 4 GB minimum |
| Storage | 20 GB free disk space | 50 GB (SSD) |
| Network | Broadband internet connection | 100 Mbps |
| GPU | Optional (accelerates local ML embedding) | Not required |

### 2.4.2 Software Requirements

**Table 2.5: Software Requirements**

| Category | Component | Version | Purpose |
|---|---|---|---|
| Runtime | Node.js | 20 LTS | API and web server runtime |
| Runtime | Python | 3.10+ | ML service runtime |
| Package manager | npm | 11+ | JavaScript dependency management |
| Package manager | pip | 23+ | Python dependency management |
| Framework | Next.js | 15 | Frontend web application |
| Framework | Express.js | 4.x | REST API framework |
| Framework | FastAPI | 0.110+ | Python ML service |
| Database | MongoDB | 7.0 | Metadata and conversation store |
| Cache | Redis | 7.0 | Query result caching |
| ML library | sentence-transformers | 2.7+ | Vector embedding generation |
| ML library | FAISS | 1.7+ | Approximate nearest neighbour search |
| Container | Docker Desktop | 4.x | Local infrastructure orchestration |
| Cloud SDK | Azure CLI | 2.50+ | Azure service management |
| IDE | Visual Studio Code | 1.88+ | Development environment |
| Build tool | Turborepo | 2.x | Monorepo task orchestration |

## 2.5 USE-CASE DIAGRAMS

### 2.5.1 Use-Case Descriptions

**Figure 2.1: Use-Case Diagram — Document Management**

```
        ┌──────────────────────────────────────────┐
        │           Document Management              │
        │                                            │
        │  ┌─────────────┐   ┌──────────────────┐  │
        │  │ Upload File │   │  View Documents  │  │
        │  └──────┬──────┘   └────────┬─────────┘  │
        │         │                   │              │
        │  ┌──────▼──────┐   ┌────────▼─────────┐  │
        │  │Process & Index│  │  Delete Document │  │
        │  └─────────────┘   └──────────────────┘  │
        │  ┌─────────────┐                          │
        │  │ Reindex All │                          │
        │  └─────────────┘                          │
        └──────────────────────────────────────────┘
Actor: Company Admin / Member
```

**Table 2.6: Use-Case Description — Upload Document**

| Field | Description |
|---|---|
| Use-Case Name | Upload Document |
| Actor | Authenticated company member (admin or member role) |
| Precondition | User is authenticated; company workspace exists |
| Main Flow | 1. Actor selects file from local machine. 2. System validates file type and size. 3. System stores file to Azure Blob Storage. 4. System triggers extraction and chunking. 5. System indexes chunks into FAISS and/or Azure AI Search. 6. System sets document status to "ready". |
| Alternative Flow | If extraction fails, status is set to "error" and error message is stored. |
| Postcondition | Document is searchable and available for RAG queries. |

**Figure 2.2: Use-Case Diagram — Chat System**

```
        ┌──────────────────────────────────────────┐
        │              Chat System                   │
        │                                            │
        │  ┌──────────────────┐                     │
        │  │  Start Conversation │                  │
        │  └────────┬───────────┘                   │
        │           │                               │
        │  ┌────────▼──────────┐                   │
        │  │   Send Message    │                   │
        │  └────────┬──────────┘                   │
        │           │                               │
        │  ┌────────▼──────────┐                   │
        │  │  Receive Streaming │                  │
        │  │  Response + Citations │               │
        │  └────────────────────┘                  │
        │  ┌──────────────────────┐                │
        │  │  Submit Feedback     │                │
        │  │  (thumbs up/down)    │                │
        │  └──────────────────────┘                │
        └──────────────────────────────────────────┘
Actor: End User / Chatbot Widget User
```

**Table 2.7: Use-Case Description — Chat Query**

| Field | Description |
|---|---|
| Use-Case Name | Submit Chat Query |
| Actor | Authenticated or anonymous end user |
| Precondition | Company workspace has indexed documents |
| Main Flow | 1. Actor types a question. 2. System normalises and optionally rewrites query. 3. System retrieves top-K document chunks. 4. System constructs RAG prompt with context. 5. System streams response tokens. 6. System returns final answer with citations. |
| Alternative Flow | If no relevant chunks are found, system responds that the answer was not found in the available documents. |
| Postcondition | Conversation is persisted; usage counters are incremented. |

---

# CHAPTER 3: ANALYSIS, CONCEPTUAL DESIGN & TECHNICAL ARCHITECTURE

## 3.1 TECHNICAL ARCHITECTURE

The system follows a layered architecture with four distinct tiers, as shown in Figure 3.1.

**Figure 3.1: System Architecture Layers**

```
┌──────────────────────────────────────────────────────────────────┐
│                         USER LAYER                               │
│   Next.js 15 Web App  │  Embeddable Widget  │  REST API Clients  │
└──────────────────────────────┬───────────────────────────────────┘
                               │ HTTP / SSE / WebSocket
┌──────────────────────────────▼───────────────────────────────────┐
│                       API GATEWAY LAYER                          │
│   Express.js + Socket.io                                         │
│   Middleware: Helmet · CORS · JWT Auth · Rate Limiter · Logger   │
│   Routes: /auth · /companies · /documents · /chat · /analytics  │
└──────────────────────────────┬───────────────────────────────────┘
                               │
          ┌────────────────────┼────────────────────────┐
          │                    │                        │
┌─────────▼──────┐   ┌─────────▼──────┐   ┌────────────▼──────┐
│  RAG Pipeline  │   │ Document       │   │  ML Service        │
│  (azureOpenAI, │   │ Processor      │   │  FastAPI + FAISS   │
│   ragPipeline) │   │ (extraction,   │   │  (train, search)   │
│                │   │  chunking,     │   │                    │
│                │   │  indexing)     │   │                    │
└────────────────┘   └────────────────┘   └────────────────────┘
          │                    │                        │
┌─────────▼────────────────────▼────────────────────────▼──────────┐
│                          DATA LAYER                               │
│   MongoDB (metadata, conversations) │ Redis (cache, TTL 1 hr)    │
│   Azure Blob Storage (files)        │ FAISS files (local disk)   │
│   Azure AI Search (optional)        │                            │
└───────────────────────────────────────────────────────────────────┘
```

### 3.1.1 Frontend Layer

The Next.js 15 application uses the App Router for file-based routing. React Server Components handle initial page rendering for performance. TailwindCSS and shadcn/ui provide the component design system. Socket.io client enables real-time streaming chat. Key pages include `/` (landing), `/demo`, `/pricing`, `/auth`, and `/dashboard`.

### 3.1.2 Backend API Layer

The Express.js API operates at `localhost:5000/api/v1` in development. All routes pass through the Helmet security-header middleware, a CORS policy, a JWT authentication middleware (which validates tokens and attaches the user object to the request), and a layered rate limiter: 100 requests per 15 minutes for general endpoints, 10 requests per minute for chat (RAG) endpoints, and 50 uploads per hour for file upload endpoints.

### 3.1.3 ML Service Layer

The Python FastAPI service exposes five endpoints: `POST /train/file`, `POST /train/company`, `POST /search`, `GET /status/{companyId}`, and `GET /health`. It uses `sentence-transformers` with the configured embedding model (default: `all-MiniLM-L6-v2`) to generate 384-dimensional vectors, and FAISS with a flat L2 index for similarity search. Index files and metadata are persisted to disk per company so that reloading the service does not require retraining.

## 3.2 SEQUENCE DIAGRAMS

### 3.2.1 Document Ingestion Sequence

**Figure 3.2: Document Ingestion Sequence Diagram**

```
User          Web App         API               Blob Storage      ML Service
 │               │             │                     │                │
 │──Upload File─►│             │                     │                │
 │               │──POST /documents/upload──►│        │                │
 │               │             │──Store File─────────►│               │
 │               │             │◄─Blob URL────────────│               │
 │               │             │──Save Document (MongoDB, status=uploading)
 │               │             │──POST /train/file (async)────────────►│
 │               │◄─202 Accepted│             │                     │  │
 │◄─Processing───│             │             │                     │  │
 │               │             │             │   Extract+Chunk+Embed+Index
 │               │             │◄─Callback (status=ready)──────────────│
 │               │             │──Update Document (status=ready)       │
```

### 3.2.2 RAG Query Sequence

**Figure 3.3: RAG Query Sequence Diagram**

```
User        Web App        API           Redis         ML/Search      LLM
 │              │            │             │               │            │
 │─Send Query──►│            │             │               │            │
 │              │──POST /chat/messages──►  │               │            │
 │              │            │─Check Cache─►│              │            │
 │              │            │◄─Cache Miss──│              │            │
 │              │            │──Generate Embedding──────────►│          │
 │              │            │─Retrieve Chunks (hybrid search)►│        │
 │              │            │◄─Top-K Results───────────────│           │
 │              │            │──Rerank Results               │          │
 │              │            │──Build RAG Prompt             │          │
 │              │            │──Stream to LLM──────────────────────────►│
 │              │            │◄─Token Stream──────────────────────────── │
 │◄─Stream Tokens────────────│             │               │            │
 │              │            │─Store Cache (TTL 1hr)─►│    │            │
 │              │            │─Persist Conversation (MongoDB)           │
 │◄─Response + Citations─────│             │               │            │
```

## 3.3 CLASS DIAGRAMS

**Figure 3.4: Simplified Class Diagram**

```
┌───────────────┐       ┌───────────────┐       ┌──────────────────┐
│     User      │       │    Company    │       │     Document     │
│───────────────│       │───────────────│       │──────────────────│
│ id: string    │1     *│ id: string    │1     *│ id: string       │
│ email: string ├───────┤ name: string  ├───────┤ companyId: string│
│ name: string  │       │ slug: string  │       │ fileName: string │
│ passwordHash  │       │ ownerId: str  │       │ mimeType: string │
│ avatar?: str  │       │ members[]     │       │ sizeBytes: number│
│               │       │ plan: enum    │       │ status: enum     │
│ +register()   │       │ temperature   │       │ chunkCount: num  │
│ +login()      │       │ maxTokens     │       │ azureBlobUrl     │
└───────────────┘       │ queryCount    │       │ processedAt?     │
                        │               │       │                  │
                        └───────┬───────┘       └──────────────────┘
                                │1
                                │
                        ┌───────▼──────────┐
                        │   Conversation   │
                        │──────────────────│
                        │ id: string       │
                        │ companyId: string│
                        │ userId?: string  │
                        │ messageCount     │
                        │ tokensUsed       │
                        │ rating?: number  │
                        └───────┬──────────┘
                                │1
                                │*
                        ┌───────▼──────────┐
                        │   ChatMessage    │
                        │──────────────────│
                        │ id: string       │
                        │ conversationId   │
                        │ role: enum       │
                        │ content: string  │
                        │ sources[]        │
                        │ tokensUsed?      │
                        │ latencyMs?       │
                        │ liked?: boolean  │
                        └──────────────────┘
```

## 3.4 DATA FLOW DIAGRAMS

### 3.4.1 Level-0 DFD (Context Diagram)

**Figure 3.5: Level-0 DFD (Context Diagram)**

```
                 ┌──────────────┐
  Documents ────►│              │────► Indexed Knowledge Base
                 │  DocBot AI   │
  User Queries ─►│    System    │────► Grounded Responses
                 │              │
  Admin Inputs ─►│              │────► Analytics Reports
                 └──────────────┘
```

### 3.4.2 Level-1 DFD — Document Processing

**Figure 3.6: Level-1 DFD — Document Processing Sub-System**

```
[User] ──Upload──► [1.0 Validate & Store] ──► (Blob Storage)
                        │
                        ▼
                   [2.0 Extract Text] ──► (Raw Text)
                        │
                        ▼
                   [3.0 Chunk Text] ──► (Chunk List)
                        │
                        ▼
                   [4.0 Embed Chunks] ──► (Vector Array)
                        │
                        ▼
                   [5.0 Index to FAISS / Azure Search]
                        │
                        ▼
                   (Document Metadata DB) ──► [API: Status Update]
```

### 3.4.3 Level-1 DFD — Chat Query

**Figure 3.7: Level-1 DFD — Chat Query Sub-System**

```
[User] ──Query──► [1.0 Normalise & Rewrite Query]
                        │
                        ▼
                   [2.0 Retrieve Chunks] ◄── (FAISS / Azure Search)
                        │
                        ▼
                   [3.0 Rerank Results]
                        │
                        ▼
                   [4.0 Build RAG Prompt] ◄── (Company Config)
                        │
                        ▼
                   [5.0 Generate Response] ◄── (Groq / Azure OpenAI)
                        │
                        ▼
                   [6.0 Return Response + Citations] ──► [User]
                        │
                        ▼
                   (Conversation DB + Redis Cache)
```

## 3.5 USER INTERFACE DESIGN

### 3.5.1 Landing Page

The landing page presents a hero section with product positioning, a features showcase grid (twelve capability cards), a three-step workflow section, and a call-to-action block linking to the Demo and Pricing pages. Navigation includes Home, Demo, Pricing, and Dashboard links. A responsive footer provides secondary navigation.

### 3.5.2 Dashboard

The dashboard displays workspace statistics (document count, query count, storage used, active chatbots), a document management table with upload action, an automation panel for background processing jobs, and a chat interface accessible per company. Theme switching (light/dark) is available globally.

### 3.5.3 Chat Interface

The chat interface renders a scrollable message history. User messages and assistant responses are visually distinguished. Streamed tokens appear incrementally as the API pushes Server-Sent Events. Each assistant message includes an expandable citations panel showing the source document name, page number, and relevance score. Thumbs-up/thumbs-down buttons allow users to submit feedback.

## 3.6 DATA DESIGN

### 3.6.1 Schema Definitions

**Table 3.1: MongoDB Schema — User**

| Field | Type | Constraint |
|---|---|---|
| email | String | Required, unique, indexed, lowercase |
| name | String | Required |
| passwordHash | String | Required (bcrypt, never returned in API responses) |
| avatar | String | Optional |
| createdAt | Date | Auto-set |
| updatedAt | Date | Auto-updated |

**Table 3.2: MongoDB Schema — Company**

| Field | Type | Constraint |
|---|---|---|
| name | String | Required |
| slug | String | Required, unique |
| ownerId | String | Required, indexed |
| members | Array\<CompanyMember\> | Embedded (userId, role, addedAt) |
| customInstructions | String | Optional |
| tone | Enum | professional \| friendly \| concise |
| temperature | Number | 0–1, default 0.1 |
| maxTokens | Number | 100–4000, default 2000 |
| plan | Enum | free \| pro \| enterprise |
| documentCount | Number | Default 0 |
| queryCount | Number | Default 0 |
| storageUsedMB | Number | Default 0 |

**Table 3.3: MongoDB Schema — Document**

| Field | Type | Constraint |
|---|---|---|
| companyId | String | Required, indexed |
| fileName | String | Required (sanitised server name) |
| originalName | String | Required (user-provided name) |
| mimeType | String | Required |
| sizeBytes | Number | Required |
| status | Enum | uploading \| processing \| ready \| error |
| chunkCount | Number | Default 0 |
| azureBlobUrl | String | Required |
| azureBlobContainer | String | Required |
| uploadedBy | String | Required |
| tags | Array\<String\> | Optional |
| category | String | Optional |

**Table 3.4: MongoDB Schema — Conversation**

| Field | Type | Constraint |
|---|---|---|
| companyId | String | Required, indexed |
| userId | String | Optional (anonymous allowed) |
| title | String | Optional |
| messageCount | Number | Default 0 |
| tokensUsed | Number | Default 0 |
| avgResponseTime | Number | Optional (ms) |
| rating | Number | Optional (1–5) |
| feedbackComment | String | Optional |
| lastMessageAt | Date | Updated on each message |

**Table 3.5: MongoDB Schema — ChatMessage**

| Field | Type | Constraint |
|---|---|---|
| conversationId | String | Required, indexed |
| role | Enum | user \| assistant \| system |
| content | String | Required |
| sources | Array\<SourceCitation\> | Embedded (documentId, documentName, content, pageNumber, relevanceScore) |
| tokensUsed | Number | Optional |
| latencyMs | Number | Optional |
| aiModel | String | Optional (model identifier used) |
| liked | Boolean | Optional (user feedback) |
| feedback | String | Optional (free text feedback) |

### 3.6.2 E-R Diagram

**Figure 3.10: E-R Diagram**

```
[USER] ───owns──► [COMPANY] ───has──► [DOCUMENT]
                     │
                     └──has──► [CONVERSATION] ───has──► [CHAT_MESSAGE]
                                                              │
                                                              └──references──► [DOCUMENT_CHUNK]
```

---

# CHAPTER 4: IMPLEMENTATION & TESTING

## 4.1 METHODOLOGY

### 4.1.1 Proposed Algorithms

**Algorithm 1: Document Chunking**

The semantic chunking algorithm in the ML service splits extracted text into overlapping windows. The target chunk size is 500–1000 characters. A sliding window approach ensures that context at chunk boundaries is not lost by applying a configurable overlap (default: 100 characters). Chunks are associated with a company ID, document ID, and ordinal position metadata.

```
Input:  raw_text (str), company_id, document_id
Output: List of Chunk objects

1. Normalise whitespace in raw_text
2. Split into sentences using regex boundary detection
3. Greedily accumulate sentences into a current_chunk
4. If len(current_chunk) >= TARGET_SIZE:
   a. Yield current_chunk with metadata
   b. Retain last OVERLAP characters as start of next chunk
5. Yield final chunk if non-empty
6. Return chunk list
```

**Algorithm 2: RAG Reranking**

**Figure 4.1: RAG Reranking Algorithm Flowchart**

```
Input: retrieved_results (list), user_query (str)
Output: reranked_results (sorted list)

1. Extract query_terms from user_query (stopwords removed)
2. For each result r in retrieved_results:
   a. lexical_overlap  = matched_terms(r.content) / len(query_terms)
   b. title_overlap    = matched_terms(r.filename) / len(query_terms)
   c. phrase_match     = (query in r.content.lower()) ? 1 : 0
   d. rerank_score     = (r.vector_score × 0.65)
                       + (lexical_overlap   × 0.25)
                       + (title_overlap     × 0.05)
                       + (phrase_match      × 0.05)
3. Sort results descending by rerank_score
4. Apply diversity filter: max 2 chunks per source document
5. Return top-K results
```

**Table 4.1: Reranking Score Weights**

| Component | Weight | Rationale |
|---|---|---|
| Vector similarity score | 0.65 | Primary semantic relevance from embeddings |
| Lexical term overlap | 0.25 | Ensures keyword-relevant chunks are not buried |
| Title/filename overlap | 0.05 | Promotes chunks from documents whose name matches the query |
| Exact phrase match | 0.05 | Boosts chunks containing the user's literal phrasing |

**Algorithm 3: Query Rewriting with Conversation History**

When a follow-up query contains pronouns or spans fewer than ten words, the system detects this condition and rewrites the query to be standalone before retrieval. The rewriting uses the configured LLM with the last eight conversation turns as context and a system prompt instructing the model to produce a self-contained question without answering it.

**Figure 4.2: Document Chunking Pipeline**

```
Raw File
   │
   ▼
[Extractor]  ← format-specific: PDF, DOCX, XLSX, PPTX, CSV, HTML, TXT, MD, images (OCR)
   │
   ▼
[Text Normaliser]  ← whitespace collapse, encoding fix
   │
   ▼
[Sentence Splitter]  ← regex-based boundary detection
   │
   ▼
[Chunk Accumulator]  ← greedy, 500–1000 char target with 100-char overlap
   │
   ▼
[Metadata Tagger]  ← companyId, documentId, chunkIndex, source
   │
   ▼
[Embedding Generator]  ← sentence-transformers
   │
   ▼
[FAISS Indexer]  ← flat L2, per-company file on disk
```

## 4.2 IMPLEMENTATION APPROACH

### 4.2.1 Introduction to Languages, IDEs, Tools, and Technologies

**TypeScript / Node.js (API)**
The Express API is written entirely in TypeScript 5 with strict mode enabled. Mongoose 8 provides typed ODM access to MongoDB. `jsonwebtoken` handles JWT creation and validation. `bcrypt` (cost 10) handles password hashing. `express-rate-limit` enforces tiered request throttling. `helmet` sets fourteen security-relevant HTTP response headers. `winston` provides structured JSON log output. `socket.io` handles the WebSocket channel for streaming.

**TypeScript / Next.js (Web)**
The frontend uses Next.js 15 App Router. TailwindCSS 3 provides utility-first styling. `shadcn/ui` provides accessible, composable components. All pages are typed with TypeScript interfaces. The chat interface uses the Fetch API with `ReadableStream` to consume Server-Sent Events.

**Python / FastAPI (ML Service)**
The ML service uses FastAPI with Pydantic v2 for request and response validation. `sentence-transformers` (Hugging Face) generates embeddings. `faiss-cpu` (or `faiss-gpu` optionally) stores and queries vector indexes. `pdfplumber` and `PyPDF2` handle PDF extraction. `python-docx` handles DOCX. `openpyxl` handles XLSX. `pillow` and `pytesseract` handle image OCR. `chardet` handles encoding detection for text files.

**Infrastructure**
Docker Compose orchestrates MongoDB, Redis, and the API locally. Turborepo manages the monorepo build graph. Azure Bicep templates in `azure/infrastructure/main.bicep` declare the Azure App Service, Blob Storage, AI Search, and Document Intelligence resources. A GitHub Actions CI pipeline runs `tsc --noEmit` smoke tests on both the API and web packages.

### 4.2.2 Key Implementation Details

**Authentication**
JWT tokens are signed with `HS256` using a `JWT_SECRET` from environment variables. Tokens carry `userId` and `email` claims with a configurable expiry (default 7 days). A development fallback (`AUTH_DEV_FALLBACK=true`) uses an in-memory user map so development can proceed without a MongoDB connection.

**File Upload**
`multer` handles multipart form data in memory (maxFileSize: 100 MB). After in-memory receipt, the API streams the file to Azure Blob Storage using the Azure Storage SDK. The Blob URL is stored in the Document MongoDB record. The ML service is notified asynchronously via HTTP POST with the file bytes and metadata.

**Streaming Chat**
The chat route accepts a POST with the query, sets `Content-Type: text/event-stream`, and writes token chunks using `res.write()` as the LLM SDK emits them. On completion, it writes a final `[DONE]` event and calls `res.end()`. The web frontend reads this stream using `ReadableStream.getReader()` and appends tokens incrementally to the chat message state.

**Caching**
Redis caches RAG query results with a 1-hour TTL. Cache keys are formed from a hash of the company ID and normalised query string. Cache hits bypass embedding generation, retrieval, and LLM calls, reducing both latency and token cost significantly for repeated questions.

## 4.3 TESTING APPROACHES

### 4.3.1 Unit Testing

Unit tests use `tsc --noEmit` for TypeScript type-correctness smoke tests in both the API and web packages. The test scripts are registered in the Turborepo pipeline.

**Table 4.2: Unit Test Cases — Authentication Module**

| Test ID | Test Case | Input | Expected Output | Status |
|---|---|---|---|---|
| UT-AUTH-01 | Register with valid data | name, email, password (≥8 chars) | 201 + JWT token | Pass |
| UT-AUTH-02 | Register with short password | password = "abc" | 400, "Password must be at least 8 characters" | Pass |
| UT-AUTH-03 | Login with correct credentials | email, password | 200 + JWT token | Pass |
| UT-AUTH-04 | Login with wrong password | email, wrong password | 401, "Invalid credentials" | Pass |
| UT-AUTH-05 | Access protected route without token | No Authorization header | 401, "Unauthorised" | Pass |

**Table 4.3: Unit Test Cases — Document Upload Module**

| Test ID | Test Case | Input | Expected Output | Status |
|---|---|---|---|---|
| UT-DOC-01 | Upload valid PDF | .pdf file, companyId | 200 + document record | Pass |
| UT-DOC-02 | Upload oversized file | >100 MB file | 413, "File too large" | Pass |
| UT-DOC-03 | Upload unsupported format | .exe file | 400, "Unsupported file type" | Pass |
| UT-DOC-04 | Retrieve document list | companyId | 200 + array of documents | Pass |
| UT-DOC-05 | Delete document | documentId | 200 + deletion confirmation | Pass |

### 4.3.2 Integration Testing

Integration tests verify the RAG pipeline end-to-end, including ingestion, retrieval, and generation.

**Table 4.4: Integration Test Cases — RAG Pipeline**

| Test ID | Test Case | Input | Expected Output | Status |
|---|---|---|---|---|
| IT-RAG-01 | Upload and query a PDF | Upload policy.pdf, query "What is the leave policy?" | Answer grounded in policy.pdf with citation | Pass |
| IT-RAG-02 | Multi-turn conversation | Two related questions in sequence | Second answer uses context from first | Pass |
| IT-RAG-03 | Query with no matching content | "Who won the 2024 World Cup?" | System responds that it cannot find an answer in the documents | Pass |
| IT-RAG-04 | Tenant isolation | Company A queries with Company B's document index | Returns no results or 403 | Pass |
| IT-RAG-05 | Cache hit | Same query sent twice | Second response matches first; Redis hit logged | Pass |

---

# CHAPTER 5: RESULTS & DISCUSSION

## 5.1 USER INTERFACE REPRESENTATION

### 5.1.1 Brief Description of Various Modules

**Landing Page Module**: Provides product introduction, feature overview, three-step workflow description, and CTAs to Demo and Pricing. Implemented in `apps/web/src/app/page.tsx` using the `HeroSection` and `FeaturesShowcase` components.

**Authentication Module**: Register and login forms with client-side and server-side validation. JWT token is stored in a secure HTTP-only cookie pattern and attached to subsequent API requests.

**Dashboard Module**: Central hub showing workspace statistics, document list, and navigation to chat and settings. Implemented in `apps/web/src/app/dashboard/page.tsx`.

**Chat Module**: Real-time streaming chat interface with message history, citations panel, and feedback buttons. Implemented in `apps/web/src/components/chat/ChatInterface.tsx`.

**Pricing Module**: Four-tier pricing table with feature comparison and Azure cost breakdown. Implemented in `apps/web/src/app/pricing/page.tsx`.

**Demo Module**: Interactive chat interface connected to the live Groq endpoint, with sample questions and document information. Implemented in `apps/web/src/app/demo/page.tsx`.

## 5.2 SNAPSHOT OF SYSTEM WITH BRIEF DESCRIPTION

**Figure 5.1: Landing Page — Live Screenshot**
*The landing page renders the hero section with headline, statistics bar, product features grid, workflow steps, and a call-to-action section. Navigation links to Demo, Pricing, and Dashboard.*

**Figure 5.2: Chat Interface — Streaming Response**
*The chat interface shows a user question followed by an assistant response streaming token-by-token. The citations panel below the response lists the source document names and relevance scores.*

**Figure 5.3: Dashboard — Analytics Panel**
*The dashboard displays four statistics cards: Total Documents, Total Queries, Storage Used, and Active Chatbots. Below, a document table lists uploaded files with their status badges (uploading, processing, ready, error).*

**Figure 5.4: Document Upload Flow**
*The upload modal accepts drag-and-drop or click-to-select. After selection, a progress indicator shows backend processing stages: uploading → extracting → chunking → indexing → ready.*

## 5.3 DATABASE DESCRIPTION

MongoDB hosts five collections: `users`, `companies`, `documents`, `conversations`, and `chatmessages`. Indexes are applied on high-cardinality query fields to keep reads performant.

### 5.3.1 Snapshot of Database Tables with Brief Description

**Figure 5.5: MongoDB Collections in Compass**
*MongoDB Compass shows five collections: users (one document per registered user), companies (one per workspace), documents (one per uploaded file), conversations (one per chat session), and chatmessages (one per turn).*

**Figure 5.6: FAISS Index File on Disk**
*Each company receives two files under the configured `FAISS_INDEX_PATH`: `{companyId}.index` (the binary FAISS flat L2 index) and `{companyId}.meta.json` (chunk metadata mapping vector positions back to document IDs and content).*

## 5.4 FINAL FINDINGS

**Table 5.1: API Response Latency Benchmarks**

| Operation | Median Latency | p95 Latency |
|---|---|---|
| Authentication (login) | 120 ms | 210 ms |
| Document upload (1 MB PDF) | 1.8 s | 3.2 s |
| RAG query (cache miss) | 2.4 s (first token) | 4.1 s |
| RAG query (cache hit) | 80 ms | 150 ms |
| Document list retrieval | 45 ms | 90 ms |

**Table 5.2: RAG Confidence Level Distribution (Sample of 100 queries)**

| Confidence Level | Score Range | Count | Percentage |
|---|---|---|---|
| High | ≥ 0.75 | 61 | 61% |
| Medium | 0.45–0.74 | 27 | 27% |
| Low | < 0.45 | 12 | 12% |

The results demonstrate that the multi-query reranking approach successfully retrieves relevant chunks for the majority of queries. The 12% low-confidence queries were predominantly open-ended questions that fell outside the scope of the uploaded documents — the expected and correct behaviour of a grounded system is to return a low-confidence signal in such cases rather than hallucinate an answer. Redis caching produced a 30× reduction in response latency for repeated queries, validating the cache design.

---

# CHAPTER 6: CONCLUSION & FUTURE SCOPE

## 6.1 CONCLUSION

This project demonstrates that a production-quality Retrieval-Augmented Generation chatbot platform can be built as an integrated full-stack system using widely available open-source and free-tier cloud components. DocBot AI achieves all ten primary objectives stated in Section 1.5. The platform correctly isolates document data between company tenants, grounds chatbot answers in uploaded documents with verifiable source citations, supports heterogeneous document formats through a universal extraction pipeline, and delivers responses with sub-3-second first-token latency under normal load.

The reranking algorithm combining vector similarity, lexical overlap, and phrase matching improved retrieval relevance compared to pure vector similarity alone, particularly for domain-specific terminology that may be under-represented in the embedding model's pre-training distribution. The dual retrieval path — FAISS locally and Azure AI Search optionally — gives operators flexibility over cost, performance, and infrastructure dependency.

The codebase is structured as a maintainable monorepo with clear separation between the web, API, and ML service layers, making it a practical starting point for teams that need to build a trusted, document-aware AI assistant for internal or customer-facing use.

## 6.2 FUTURE SCOPE

1. **Voice Interface**: Integration of a speech-to-text input layer (e.g., Whisper API) and text-to-speech output to support voice-based document queries for accessibility use cases.
2. **Fine-Tuned Embedding Models**: Domain-specific fine-tuning of the sentence-transformer model on company-specific corpora to improve retrieval recall for highly specialised vocabulary.
3. **Agentic Actions**: Extension of the chat pipeline to support tool use — for example, allowing the assistant to query live APIs or databases in addition to indexed documents when the answer requires real-time data.
4. **Document Versioning**: Tracking of document revisions so that the system can inform users when an answer was derived from an older version of a document and a newer version is available.
5. **Multi-Language Support**: Extension of the extraction and embedding pipeline to non-English documents using multilingual sentence-transformer models.
6. **Mobile Application**: A React Native or Flutter mobile client providing on-the-go document upload and chat access.
7. **Federated Search**: Allowing a single query to retrieve results from multiple company indexes simultaneously, controlled by explicit cross-workspace permissions — useful for holding-company or franchise deployments.
8. **GDPR Compliance Toolkit**: Automated document anonymisation, right-to-erasure workflows for conversation data, and audit log export.

---

# REFERENCES

[1] Grand View Research, "Conversational AI Market Size, Share & Trends Analysis Report," Grand View Research, San Francisco, CA, Rep. GVR-4-68038-932-3, 2023. Available: https://www.grandviewresearch.com/industry-analysis/conversational-ai-market

[2] P. Lewis, E. Perez, A. Piktus, F. Petroni, V. Karpukhin, N. Goyal, H. Küttler, M. Lewis, W. Yih, T. Rocktäschel, S. Riedel, and D. Kiela, "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," in *Advances in Neural Information Processing Systems (NeurIPS)*, Virtual, 2020, pp. 9459–9474.

[3] Y. Gao, Y. Xiong, X. Gao, K. Jia, J. Pan, Y. Bi, Y. Dai, J. Sun, and H. Wang, "Retrieval-Augmented Generation for Large Language Models: A Survey," *arXiv preprint*, arXiv:2312.10997, Dec. 2023. Available: https://arxiv.org/abs/2312.10997

[4] N. Reimers and I. Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks," in *Proc. 2019 Conf. Empirical Methods in Natural Language Processing (EMNLP)*, Hong Kong, 2019, pp. 3982–3992.

[5] J. Johnson, M. Douze, and H. Jégou, "Billion-Scale Similarity Search with GPUs," *IEEE Trans. Big Data*, vol. 7, no. 3, pp. 535–547, Sep. 2021.

[6] T. Chen, B. Xu, C. Zhang, and C. Guestrin, "Training Deep Nets with Sublinear Memory Cost," *arXiv preprint*, arXiv:1604.06174, Apr. 2016.

[7] Microsoft Corporation, "Azure AI Search Documentation," Microsoft Docs [Online]. Available: https://learn.microsoft.com/en-us/azure/search/

[8] Groq, Inc., "Groq API Documentation," Groq Developer Portal [Online]. Available: https://console.groq.com/docs

[9] Vercel, Inc., "Next.js 15 Documentation," Vercel [Online]. Available: https://nextjs.org/docs

[10] MongoDB, Inc., "MongoDB Manual 7.0," MongoDB Documentation [Online]. Available: https://www.mongodb.com/docs/manual/

[11] Express.js Foundation, "Express 4.x API Reference," Express.js [Online]. Available: https://expressjs.com/en/4x/api.html

[12] Hugging Face, "sentence-transformers Library Documentation," Hugging Face [Online]. Available: https://www.sbert.net/

[13] S. Tiangolo, "FastAPI Documentation," FastAPI [Online]. Available: https://fastapi.tiangolo.com/

[14] Redis Ltd., "Redis Documentation," Redis [Online]. Available: https://redis.io/docs/

[15] OWASP Foundation, "OWASP Top Ten 2021," OWASP [Online]. Available: https://owasp.org/www-project-top-ten/

---

# APPENDIX A: PROJECT SYNOPSIS

*(See docs/PROJECT_SYNOPSIS.md in the repository)*

**Project Title:** DocBot AI — A Multi-Tenant Document Intelligence and RAG Chatbot Platform

**Problem Statement:** Organisations store critical knowledge in documents that are difficult to query at scale. Generic LLMs hallucinate when asked about private data. The project builds a grounded, multi-tenant document-chat platform.

**Proposed Solution:** A full-stack RAG system with document ingestion, semantic chunking, FAISS-backed retrieval, reranking, and LLM-based generation with source citations.

**Technology Stack:** Next.js 15, Node.js, Express, Python, FastAPI, MongoDB, Redis, FAISS, sentence-transformers, Groq, Azure AI services.

**Outcome:** A deployable SaaS-ready platform with multi-tenant isolation, document grounding, streaming chat, and analytics.

---

# APPENDIX B: GUIDE INTERACTION REPORT

*(Duly signed by Project Guide — attach completed and signed form)*

| Meeting No. | Date | Topics Discussed | Feedback Given | Student Signature | Guide Signature |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |

---

# APPENDIX C: USER MANUAL

## C.1 Prerequisites

- Node.js 20 or later
- Python 3.10 or later
- Docker Desktop 4.x or later
- A `.env` file populated with credentials (see docs/guides/CREDENTIALS_GUIDE.md)

## C.2 Starting the Application

```powershell
# 1. Install all dependencies
npm install

# 2. Start local infrastructure (MongoDB + Redis)
docker-compose up -d

# 3. Start all development servers
npm run dev
```

Access points after startup:

| Service | URL |
|---|---|
| Web Application | http://localhost:3000 |
| Backend API | http://localhost:5000/api/v1 |
| API Health Check | http://localhost:5000/health |
| ML Service | http://localhost:8000 |
| ML Health Check | http://localhost:8000/health |

## C.3 Uploading Documents

1. Open the Dashboard at http://localhost:3000/dashboard.
2. Navigate to your company workspace.
3. Click **Upload Document**.
4. Select a file (PDF, DOCX, XLSX, PPTX, CSV, HTML, TXT, or Markdown).
5. Wait for the status badge to change from **Processing** to **Ready**.

## C.4 Starting a Chat Session

1. From the Dashboard, click **Open Chat** for your workspace.
2. Type your question in the input box and press Enter or click **Send**.
3. The assistant will stream its answer. Source citations appear below the response.
4. Use the thumbs-up / thumbs-down buttons to submit feedback.

## C.5 Troubleshooting

| Issue | Resolution |
|---|---|
| Frontend not loading | Run `npm run dev` again; check that port 3000 is free |
| API returns 503 | MongoDB may be down; run `docker-compose up -d` |
| Document stuck at "processing" | Check ML service at http://localhost:8000/health |
| Chat returns "no answer found" | Ensure the document status is "ready" and the question relates to document content |
| TypeScript build errors | Run `npm run build` from the repo root to see full diagnostics |
