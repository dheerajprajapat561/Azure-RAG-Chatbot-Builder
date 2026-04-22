// ============================================================================
// AZURE AI SEARCH SERVICE WITH MONGO FALLBACK
// ============================================================================

import {
  SearchClient,
  SearchIndexClient,
  AzureKeyCredential,
} from '@azure/search-documents';
import { DocumentChunkModel } from '../models/DocumentChunk';
import { logger } from '../config/logger';

const indexName = process.env.AZURE_SEARCH_INDEX_NAME || 'rag-documents';

let searchClient: SearchClient<any> | null = null;
let indexClient: SearchIndexClient | null = null;

function hasAzureSearchCredentials(): boolean {
  const endpoint = process.env.AZURE_SEARCH_ENDPOINT;
  const apiKey = process.env.AZURE_SEARCH_API_KEY;

  return Boolean(
    endpoint &&
    apiKey &&
    !endpoint.includes('YOUR_') &&
    !apiKey.includes('YOUR_')
  );
}

function getSearchClient(): SearchClient<any> {
  if (searchClient) return searchClient;

  const endpoint = process.env.AZURE_SEARCH_ENDPOINT;
  const apiKey = process.env.AZURE_SEARCH_API_KEY;

  if (!hasAzureSearchCredentials() || !endpoint || !apiKey) {
    throw new Error(
      'Azure Search credentials not configured. Please set AZURE_SEARCH_ENDPOINT and AZURE_SEARCH_API_KEY in your .env file.'
    );
  }

  searchClient = new SearchClient(
    endpoint,
    indexName,
    new AzureKeyCredential(apiKey)
  );

  return searchClient;
}

function getIndexClient(): SearchIndexClient {
  if (indexClient) return indexClient;

  const endpoint = process.env.AZURE_SEARCH_ENDPOINT;
  const apiKey = process.env.AZURE_SEARCH_API_KEY;

  if (!hasAzureSearchCredentials() || !endpoint || !apiKey) {
    throw new Error(
      'Azure Search credentials not configured. Please set AZURE_SEARCH_ENDPOINT and AZURE_SEARCH_API_KEY in your .env file.'
    );
  }

  indexClient = new SearchIndexClient(
    endpoint,
    new AzureKeyCredential(apiKey)
  );

  return indexClient;
}

export interface SearchDocument {
  id: string;
  documentId: string;
  companyId: string;
  content: string;
  embedding?: number[];
  chunkIndex: number;
  fileName?: string;
  pageNumber?: number;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface SearchOptions {
  companyId: string;
  topK?: number;
  minScore?: number;
  filters?: Record<string, any>;
}

export interface SearchResult {
  id: string;
  documentId: string;
  content: string;
  fileName?: string;
  pageNumber?: number;
  score: number;
  metadata?: Record<string, any>;
}

async function indexDocumentsInMongo(documents: SearchDocument[]): Promise<void> {
  if (documents.length === 0) {
    return;
  }

  await DocumentChunkModel.bulkWrite(
    documents.map((document) => ({
      updateOne: {
        filter: { externalId: document.id },
        update: {
          $set: {
            externalId: document.id,
            documentId: document.documentId,
            companyId: document.companyId,
            content: document.content,
            embedding: document.embedding,
            chunkIndex: document.chunkIndex,
            fileName: document.fileName,
            pageNumber: document.pageNumber,
            metadata: document.metadata,
          },
        },
        upsert: true,
      },
    }))
  );

  logger.info('Indexed documents in Mongo fallback store', {
    count: documents.length,
  });
}

async function deleteDocumentChunksFromMongo(documentId: string): Promise<void> {
  await DocumentChunkModel.deleteMany({ documentId });
}

function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\W+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 2);
}

function scoreChunk(content: string, queryTerms: string[]): number {
  if (queryTerms.length === 0) {
    return 0.1;
  }

  const normalized = content.toLowerCase();
  let score = 0;

  for (const term of queryTerms) {
    if (normalized.includes(term)) {
      score += 1;
    }
  }

  return score / queryTerms.length;
}

async function mongoKeywordSearch(
  query: string,
  options: SearchOptions
): Promise<SearchResult[]> {
  const queryTerms = tokenizeQuery(query);
  const filter = queryTerms.length > 0
    ? {
        companyId: options.companyId,
        $or: queryTerms.map((term) => ({ content: { $regex: term, $options: 'i' } })),
      }
    : { companyId: options.companyId };

  const chunks = await DocumentChunkModel.find(filter)
    .sort({ updatedAt: -1 })
    .limit(Math.max((options.topK || 10) * 5, 20))
    .lean();

  return chunks
    .map((chunk) => ({
      id: chunk.externalId,
      documentId: chunk.documentId,
      content: chunk.content,
      fileName: chunk.fileName,
      pageNumber: chunk.pageNumber,
      score: scoreChunk(chunk.content, queryTerms),
      metadata: chunk.metadata,
    }))
    .filter((result) => !options.minScore || result.score >= options.minScore)
    .sort((left, right) => right.score - left.score)
    .slice(0, options.topK || 10);
}

export async function indexDocuments(
  documents: SearchDocument[]
): Promise<void> {
  if (!hasAzureSearchCredentials()) {
    await indexDocumentsInMongo(documents);
    return;
  }

  try {
    const client = getSearchClient();
    const batchSize = 1000;
    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize);
      await client.uploadDocuments(batch);
    }

    await indexDocumentsInMongo(documents);

    logger.info('Indexed documents to Azure AI Search', {
      count: documents.length,
      indexName,
    });
  } catch (error) {
    logger.error('Error indexing documents, falling back to Mongo store', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
    });
    await indexDocumentsInMongo(documents);
  }
}

export async function deleteDocumentChunks(documentId: string): Promise<void> {
  if (!hasAzureSearchCredentials()) {
    await deleteDocumentChunksFromMongo(documentId);
    return;
  }

  try {
    const client = getSearchClient();
    const results = await client.search('*', {
      filter: `documentId eq '${documentId}'`,
      select: ['id'],
      top: 1000,
    });

    const idsToDelete: string[] = [];
    for await (const result of results.results) {
      if (result.document.id) {
        idsToDelete.push(result.document.id);
      }
    }

    if (idsToDelete.length > 0) {
      await client.deleteDocuments('id', idsToDelete);

      logger.info('Deleted document chunks from search index', {
        documentId,
        chunksDeleted: idsToDelete.length,
      });
    }

    await deleteDocumentChunksFromMongo(documentId);
  } catch (error) {
    logger.error('Error deleting document chunks from Azure Search, falling back to Mongo cleanup', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      documentId,
    });
    await deleteDocumentChunksFromMongo(documentId);
  }
}

export async function keywordSearch(
  query: string,
  options: SearchOptions
): Promise<SearchResult[]> {
  if (!hasAzureSearchCredentials()) {
    return mongoKeywordSearch(query, options);
  }

  try {
    const client = getSearchClient();
    const results = await client.search(query, {
      filter: `companyId eq '${options.companyId}'`,
      top: options.topK || 10,
      select: ['id', 'documentId', 'content', 'fileName', 'pageNumber', 'metadata'] as any,
      queryType: 'semantic',
      semanticSearchOptions: {
        configurationName: 'default',
      },
    });

    const searchResults: SearchResult[] = [];

    for await (const result of results.results) {
      if (!options.minScore || (result.score && result.score >= options.minScore)) {
        searchResults.push({
          id: result.document.id,
          documentId: result.document.documentId,
          content: result.document.content,
          fileName: result.document.fileName,
          pageNumber: result.document.pageNumber,
          score: result.score || 0,
          metadata: result.document.metadata,
        });
      }
    }

    logger.info('Keyword search completed', {
      query,
      resultsCount: searchResults.length,
    });

    return searchResults;
  } catch (error) {
    logger.error('Error performing keyword search, falling back to Mongo', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      query,
    });
    return mongoKeywordSearch(query, options);
  }
}

export async function vectorSearch(
  embedding: number[],
  options: SearchOptions
): Promise<SearchResult[]> {
  if (!hasAzureSearchCredentials()) {
    return mongoKeywordSearch('', options);
  }

  try {
    const client = getSearchClient();
    const results = await client.search('*', {
      vectorSearchOptions: {
        queries: [
          {
            kind: 'vector',
            vector: embedding,
            kNearestNeighborsCount: options.topK || 50,
            fields: ['embedding'],
          } as any,
        ],
      },
      filter: `companyId eq '${options.companyId}'`,
      top: options.topK || 10,
      select: ['id', 'documentId', 'content', 'fileName', 'pageNumber', 'metadata'] as any,
    });

    const searchResults: SearchResult[] = [];

    for await (const result of results.results) {
      if (!options.minScore || (result.score && result.score >= options.minScore)) {
        searchResults.push({
          id: result.document.id,
          documentId: result.document.documentId,
          content: result.document.content,
          fileName: result.document.fileName,
          pageNumber: result.document.pageNumber,
          score: result.score || 0,
          metadata: result.document.metadata,
        });
      }
    }

    logger.info('Vector search completed', {
      resultsCount: searchResults.length,
    });

    return searchResults;
  } catch (error) {
    logger.error('Error performing vector search, falling back to Mongo keyword search', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
    });
    return mongoKeywordSearch('', options);
  }
}

export async function hybridSearch(
  query: string,
  embedding: number[],
  options: SearchOptions
): Promise<SearchResult[]> {
  if (!hasAzureSearchCredentials()) {
    return mongoKeywordSearch(query, options);
  }

  try {
    const client = getSearchClient();
    const results = await client.search(query, {
      vectorSearchOptions: {
        queries: [
          {
            kind: 'vector',
            vector: embedding,
            kNearestNeighborsCount: 50,
            fields: ['embedding'],
          } as any,
        ],
      },
      filter: `companyId eq '${options.companyId}'`,
      top: options.topK || 10,
      select: ['id', 'documentId', 'content', 'fileName', 'pageNumber', 'metadata'] as any,
      queryType: 'semantic',
      semanticSearchOptions: {
        configurationName: 'default',
      },
    });

    const searchResults: SearchResult[] = [];

    for await (const result of results.results) {
      if (!options.minScore || (result.score && result.score >= options.minScore)) {
        searchResults.push({
          id: result.document.id,
          documentId: result.document.documentId,
          content: result.document.content,
          fileName: result.document.fileName,
          pageNumber: result.document.pageNumber,
          score: result.score || 0,
          metadata: result.document.metadata,
        });
      }
    }

    logger.info('Hybrid search completed', {
      query,
      resultsCount: searchResults.length,
    });

    return searchResults;
  } catch (error) {
    logger.error('Error performing hybrid search, falling back to Mongo keyword search', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      query,
    });
    return mongoKeywordSearch(query, options);
  }
}
