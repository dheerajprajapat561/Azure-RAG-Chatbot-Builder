# Project Synopsis

## Overview

Document Bot is a multi-tenant document intelligence platform that enables organizations to build AI assistants on top of their private knowledge base. The system combines document ingestion, content extraction, indexing, retrieval, and chat to deliver grounded answers from company-specific data instead of relying on generic model responses.

The repository is structured as a production-oriented monorepo with a Next.js frontend, an Express API, Azure-ready integrations, and a Python ML service for local training and search workflows. This makes the platform suitable for both cloud-accelerated deployments and more flexible local or hybrid environments.

## Problem It Solves

Many teams have critical information spread across manuals, policies, proposals, onboarding guides, and support content. Finding reliable answers from that material is slow, inconsistent, and difficult to scale. Document Bot addresses this by turning static files into a searchable, chat-accessible knowledge system that can answer questions with traceable evidence.

## Core Capabilities

- Upload and manage business documents across tenant-specific workspaces.
- Extract and process text from supported file types.
- Chunk and index content for semantic and keyword retrieval.
- Generate grounded chat responses with source-aware context.
- Support SaaS-style administration, analytics, and workspace management.
- Provide both Azure-integrated and local ML-backed retrieval paths.

## Architecture Summary

The web experience lives in the Next.js application under apps/web and provides marketing pages, demo flows, dashboard views, and the user-facing chat interface. The API under apps/api handles routing, business logic, middleware, persistence, document workflows, and the core RAG pipeline. The Python service under services/ml manages local training, retraining, FAISS-based search, and search status operations.

The platform uses MongoDB for metadata and conversation persistence, Redis for caching, and optional Azure services for storage, search, OCR, and model operations. Groq is also integrated as a chat model path, which gives the project a practical alternative to an Azure-only setup.

## Primary Users

- Internal operations teams that need searchable access to policies and documentation.
- Customer support or enablement teams that want a document-grounded assistant.
- SaaS operators who need a white-label or multi-tenant document chat product.
- Developers and technical founders building AI-powered knowledge tools on a reusable foundation.

## End-To-End Workflow

1. A company uploads documents through the platform.
2. The backend stores files and triggers extraction and processing.
3. Content is chunked and indexed for retrieval.
4. A user asks a question through the chat interface.
5. The system retrieves the most relevant document chunks.
6. The selected model generates an answer using retrieved context.
7. The response is returned with supporting sources and operational metadata.

## Differentiators

- Multi-tenant structure built into the product model.
- Combination of SaaS UX, API services, and ML pipeline components in one repo.
- Support for both optional Azure accelerators and local search/training workflows.
- Focus on grounded answers instead of generic chatbot output.
- Clear path from prototype demo to deployable product.

## Current State

The codebase already includes the major building blocks for a working document-chat platform: frontend pages, chat UI, API routes, document services, retrieval logic, local ML endpoints, infrastructure templates, and operational documentation. The project is positioned as a practical foundation for teams that want to deploy a branded, document-aware AI assistant rather than start from scratch.

## Suggested One-Paragraph Description

Document Bot is a full-stack RAG application for building AI assistants on top of private company documents. It combines a Next.js web app, an Express API, Azure-ready integrations, and a Python ML service to support document ingestion, indexing, retrieval, and grounded conversational answers with citations. The platform is structured for multi-tenant SaaS use cases and gives teams a practical base for internal knowledge assistants, support copilots, and customer-facing document chat experiences.