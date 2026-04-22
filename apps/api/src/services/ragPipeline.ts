// ============================================================================
// RAG PIPELINE SERVICE
// Core RAG implementation combining search, retrieval, and generation
// ============================================================================

import {
  generateEmbeddings,
  generateRAGPrompt,
  generateChatCompletion,
  getConfiguredChatModel,
  hasAzureOpenAICredentials,
  streamChatCompletion,
} from './azureOpenAI';
import { hybridSearch, keywordSearch, SearchResult } from './azureSearch';
import { logger } from '../config/logger';
import { CompanyModel } from '../models/Company';
import { RedisCache } from '../config/redis';
import { ChatMessageModel } from '../models/Conversation';

const cache = new RedisCache();

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'at', 'be', 'by', 'for', 'from', 'how', 'i', 'in', 'is', 'it', 'me',
  'my', 'of', 'on', 'or', 'our', 'the', 'their', 'them', 'they', 'this', 'to', 'we', 'what',
  'when', 'where', 'which', 'who', 'why', 'with', 'you', 'your',
]);

// ============================================================================
// INTERFACES
// ============================================================================

export interface RAGQueryOptions {
  query: string;
  companyId: string;
  conversationId?: string;
  topK?: number;
  minScore?: number;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface RAGResult {
  answer: string;
  sources: Array<{
    documentId: string;
    documentName?: string;
    chunkId?: string;
    content: string;
    pageNumber?: number;
    relevanceScore: number;
  }>;
  confidence: {
    level: 'high' | 'medium' | 'low';
    score: number;
    reason: string;
  };
  retrieval: {
    originalQuery: string;
    normalizedQuery: string;
    standaloneQuery?: string;
    retrievalQueries: string[];
    rerankedResultCount: number;
    topScore: number;
  };
  searchLatencyMs: number;
  generationLatencyMs: number;
  totalLatencyMs: number;
  tokensUsed: number;
  searchResultCount: number;
  model: string;
}

interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface RankedSearchResult extends SearchResult {
  rerankScore: number;
  lexicalOverlap: number;
  titleOverlap: number;
  phraseMatch: boolean;
}

interface PreparedRAGContext {
  company: {
    name: string;
    customInstructions?: string;
    temperature?: number;
    maxTokens?: number;
  };
  normalizedQuery: string;
  standaloneQuery?: string;
  retrievalQuery: string;
  retrievalQueries: string[];
  conversationHistory: ConversationTurn[];
  searchLatencyMs: number;
  rankedResults: RankedSearchResult[];
  topResults: RankedSearchResult[];
  sources: RAGResult['sources'];
  confidence: RAGResult['confidence'];
  retrieval: RAGResult['retrieval'];
  messages: ReturnType<typeof generateRAGPrompt>;
}

function normalizeQuery(query: string): string {
  return query.replace(/\s+/g, ' ').trim();
}

function extractTerms(input: string): string[] {
  return normalizeQuery(input)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term));
}

function scoreOverlap(terms: string[], text: string): number {
  if (terms.length === 0) {
    return 0;
  }

  const normalizedText = text.toLowerCase();
  const matches = terms.filter((term) => normalizedText.includes(term)).length;
  return matches / terms.length;
}

function mergeSearchResults(resultSets: SearchResult[][]): SearchResult[] {
  const merged = new Map<string, SearchResult>();

  for (const results of resultSets) {
    for (const result of results) {
      const key = `${result.documentId}:${result.id}`;
      const existing = merged.get(key);

      if (!existing || result.score > existing.score) {
        merged.set(key, result);
      }
    }
  }

  return Array.from(merged.values());
}

function rerankResults(results: SearchResult[], query: string): RankedSearchResult[] {
  const queryTerms = extractTerms(query);
  const normalizedQuery = query.toLowerCase();

  return results
    .map((result) => {
      const lexicalOverlap = scoreOverlap(queryTerms, result.content);
      const titleOverlap = result.fileName ? scoreOverlap(queryTerms, result.fileName) : 0;
      const phraseMatch = normalizedQuery.length > 8 && result.content.toLowerCase().includes(normalizedQuery);
      const rerankScore =
        result.score * 0.65 +
        lexicalOverlap * 0.25 +
        titleOverlap * 0.05 +
        (phraseMatch ? 0.05 : 0);

      return {
        ...result,
        rerankScore,
        lexicalOverlap,
        titleOverlap,
        phraseMatch,
      };
    })
    .sort((left, right) => right.rerankScore - left.rerankScore);
}

function selectTopDiverseResults(results: RankedSearchResult[], limit: number): RankedSearchResult[] {
  const selected: RankedSearchResult[] = [];
  const perDocumentCount = new Map<string, number>();

  for (const result of results) {
    const currentCount = perDocumentCount.get(result.documentId) || 0;
    if (currentCount >= 2) {
      continue;
    }

    selected.push(result);
    perDocumentCount.set(result.documentId, currentCount + 1);

    if (selected.length >= limit) {
      break;
    }
  }

  return selected;
}

function buildConfidence(results: RankedSearchResult[]): RAGResult['confidence'] {
  if (results.length === 0) {
    return {
      level: 'low',
      score: 0,
      reason: 'No supporting document chunks were retrieved.',
    };
  }

  const topResults = results.slice(0, 3);
  const averageScore = topResults.reduce((sum, result) => sum + result.rerankScore, 0) / topResults.length;
  const averageLexicalOverlap = topResults.reduce((sum, result) => sum + result.lexicalOverlap, 0) / topResults.length;
  const score = Number(Math.min(1, averageScore * 0.85 + averageLexicalOverlap * 0.15).toFixed(3));

  if (score >= 0.75) {
    return {
      level: 'high',
      score,
      reason: 'Multiple top-ranked chunks strongly match the question.',
    };
  }

  if (score >= 0.45) {
    return {
      level: 'medium',
      score,
      reason: 'The answer is grounded, but the retrieved evidence is only partially aligned.',
    };
  }

  return {
    level: 'low',
    score,
    reason: 'The retrieved evidence is weak, so the answer should be treated cautiously.',
  };
}

async function getConversationHistory(conversationId?: string): Promise<ConversationTurn[]> {
  if (!conversationId) {
    return [];
  }

  const messages = await ChatMessageModel.find({ conversationId })
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  return messages
    .reverse()
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({
      role: message.role as 'user' | 'assistant',
      content: message.content,
    }));
}

function shouldRewriteQuery(query: string, history: ConversationTurn[]): boolean {
  if (history.length < 2) {
    return false;
  }

  const wordCount = normalizeQuery(query).split(' ').length;
  const hasPronouns = /\b(it|they|them|that|this|those|these|he|she|there|here|its|their)\b/i.test(query);

  return wordCount <= 10 || hasPronouns;
}

async function rewriteQueryWithHistory(
  query: string,
  history: ConversationTurn[]
): Promise<string | undefined> {
  if (!shouldRewriteQuery(query, history)) {
    return undefined;
  }

  try {
    const transcript = history
      .slice(-6)
      .map((message) => `${message.role === 'assistant' ? 'Assistant' : 'User'}: ${message.content}`)
      .join('\n');

    const { content } = await generateChatCompletion({
      messages: [
        {
          role: 'system',
          content: 'Rewrite the final user message into a single standalone search query. Preserve meaning, resolve missing references from the conversation, and return only the rewritten query.',
        },
        {
          role: 'user',
          content: `Conversation:\n${transcript}\n\nFinal user message: ${query}`,
        },
      ],
      temperature: 0,
      maxTokens: 96,
    });

    const rewritten = normalizeQuery(content.replace(/^['"]|['"]$/g, ''));
    if (!rewritten || rewritten.length < 3) {
      return undefined;
    }

    return rewritten;
  } catch (error) {
    logger.warn('Failed to rewrite query from conversation history', {
      error: error instanceof Error ? error.message : error,
    });
    return undefined;
  }
}

async function retrieveResults(
  companyId: string,
  queries: string[],
  topK: number,
  minScore: number
): Promise<SearchResult[]> {
  const useVectorSearch = hasAzureOpenAICredentials();
  const searchTasks = queries.map(async (query) => {
    if (!useVectorSearch) {
      return keywordSearch(query, {
        companyId,
        topK: Math.max(topK * 2, 12),
        minScore: Math.max(minScore - 0.2, 0.1),
      });
    }

    const { embeddings } = await generateEmbeddings(query);
    return hybridSearch(query, embeddings[0], {
      companyId,
      topK: Math.max(topK * 2, 12),
      minScore: Math.max(minScore - 0.2, 0.15),
    });
  });

  return mergeSearchResults(await Promise.all(searchTasks));
}

function createNoResultsResponse(startTime: number, query: string): RAGResult {
  return {
    answer: "I couldn't find enough supporting information in the knowledge base to answer that reliably. Try asking with a product name, policy name, document title, or another concrete detail.",
    sources: [],
    confidence: {
      level: 'low',
      score: 0,
      reason: 'No relevant sources were retrieved for the question.',
    },
    retrieval: {
      originalQuery: query,
      normalizedQuery: normalizeQuery(query),
      retrievalQueries: [normalizeQuery(query)],
      rerankedResultCount: 0,
      topScore: 0,
    },
    searchLatencyMs: 0,
    generationLatencyMs: 0,
    totalLatencyMs: Date.now() - startTime,
    tokensUsed: 0,
    searchResultCount: 0,
    model: 'none',
  };
}

async function prepareRAGContext(options: RAGQueryOptions): Promise<PreparedRAGContext | null> {
  const company = await CompanyModel.findById(options.companyId);
  if (!company) {
    throw new Error('Company not found');
  }

  const normalizedQuery = normalizeQuery(options.query);
  const conversationHistory = await getConversationHistory(options.conversationId);
  const standaloneQuery = await rewriteQueryWithHistory(normalizedQuery, conversationHistory);
  const retrievalQueries = Array.from(
    new Set([standaloneQuery, normalizedQuery].filter((query): query is string => Boolean(query)))
  );
  const retrievalQuery = retrievalQueries[0] || normalizedQuery;

  const searchStart = Date.now();
  const candidateResults = await retrieveResults(
    options.companyId,
    retrievalQueries,
    options.topK || 10,
    options.minScore || 0.35
  );
  const searchLatencyMs = Date.now() - searchStart;

  const rankedResults = rerankResults(candidateResults, retrievalQuery);

  logger.info('Search completed', {
    retrievalQueries,
    resultsCount: rankedResults.length,
    latencyMs: searchLatencyMs,
  });

  if (rankedResults.length === 0) {
    return null;
  }

  const topResults = selectTopDiverseResults(rankedResults, 5);
  const context = topResults
    .map((result, idx) => {
      const source = result.fileName || `Document ${idx + 1}`;
      const page = result.pageNumber ? ` (Page ${result.pageNumber})` : '';
      return `[Source ${idx + 1}: ${source}${page}]\n${result.content}`;
    })
    .join('\n\n---\n\n');

  const messages = generateRAGPrompt(
    options.query,
    context,
    company.name,
    company.customInstructions,
    {
      conversationHistory,
      retrievalQuery,
    }
  );

  const sources = topResults.map((result) => ({
    documentId: result.documentId,
    documentName: result.fileName,
    chunkId: result.id,
    content: `${result.content.substring(0, 220)}${result.content.length > 220 ? '...' : ''}`,
    pageNumber: result.pageNumber,
    relevanceScore: Number(result.rerankScore.toFixed(3)),
  }));
  const confidence = buildConfidence(topResults);
  const retrieval = {
    originalQuery: options.query,
    normalizedQuery,
    standaloneQuery,
    retrievalQueries,
    rerankedResultCount: rankedResults.length,
    topScore: Number((topResults[0]?.rerankScore || 0).toFixed(3)),
  };

  return {
    company,
    normalizedQuery,
    standaloneQuery,
    retrievalQuery,
    retrievalQueries,
    conversationHistory,
    searchLatencyMs,
    rankedResults,
    topResults,
    sources,
    confidence,
    retrieval,
    messages,
  };
}

// ============================================================================
// MAIN RAG QUERY FUNCTION
// ============================================================================

export async function executeRAGQuery(
  options: RAGQueryOptions
): Promise<RAGResult> {
  const startTime = Date.now();

  try {
    const normalizedQuery = normalizeQuery(options.query);
    if (!options.conversationId) {
      const cachedResult = await getCachedRAGResult(normalizedQuery, options.companyId);
      if (cachedResult) {
        return {
          ...cachedResult,
          totalLatencyMs: Date.now() - startTime,
        };
      }
    }

    const prepared = await prepareRAGContext(options);
    if (!prepared) {
      return createNoResultsResponse(startTime, options.query);
    }

    const generationStart = Date.now();
    const chatOptions = {
      messages: prepared.messages,
      temperature: options.temperature ?? prepared.company.temperature ?? 0.05,
      maxTokens: options.maxTokens ?? prepared.company.maxTokens ?? 1600,
    };

    const { content: answer, tokensUsed, model } = await generateChatCompletion(chatOptions);
    const generationLatencyMs = Date.now() - generationStart;

    const totalLatencyMs = Date.now() - startTime;

    logger.info('RAG query completed', {
      companyId: options.companyId,
      searchResults: prepared.rankedResults.length,
      sourcesUsed: prepared.sources.length,
      tokensUsed,
      confidence: prepared.confidence,
      totalLatencyMs,
    });

    // Update company query count
    await CompanyModel.findByIdAndUpdate(options.companyId, {
      $inc: { queryCount: 1 },
    });

    const result: RAGResult = {
      answer,
      sources: prepared.sources,
      confidence: prepared.confidence,
      retrieval: prepared.retrieval,
      searchLatencyMs: prepared.searchLatencyMs,
      generationLatencyMs,
      totalLatencyMs,
      tokensUsed,
      searchResultCount: prepared.rankedResults.length,
      model,
    };

    if (!options.conversationId) {
      await cacheRAGResult(normalizedQuery, options.companyId, result, 1800);
    }

    return result;
  } catch (error) {
    logger.error('Error executing RAG query', { error, options });
    throw new Error('Failed to execute RAG query');
  }
}

// ============================================================================
// STREAMING RAG QUERY
// ============================================================================

export async function* executeStreamingRAGQuery(
  options: RAGQueryOptions
): AsyncGenerator<{ type: 'token' | 'metadata'; data: any }, void, unknown> {
  const startTime = Date.now();

  try {
    const prepared = await prepareRAGContext(options);
    if (!prepared) {
      yield {
        type: 'metadata',
        data: {
          searchResults: 0,
          searchLatencyMs: 0,
          confidence: {
            level: 'low',
            score: 0,
            reason: 'No relevant sources were retrieved for the question.',
          },
          retrieval: {
            originalQuery: options.query,
            normalizedQuery: normalizeQuery(options.query),
            retrievalQueries: [normalizeQuery(options.query)],
            rerankedResultCount: 0,
            topScore: 0,
          },
          model: 'none',
        },
      };
      yield {
        type: 'token',
        data: "I couldn't find enough supporting information in the knowledge base to answer that reliably. Try asking with a product name, policy name, document title, or another concrete detail.",
      };
      return;
    }

    // Send search metadata
    yield {
      type: 'metadata',
      data: {
        searchResults: prepared.rankedResults.length,
        searchLatencyMs: prepared.searchLatencyMs,
        confidence: prepared.confidence,
        retrieval: prepared.retrieval,
        model: getConfiguredChatModel(),
      },
    };

    // Send sources before streaming answer
    yield {
      type: 'metadata',
      data: {
        sources: prepared.sources,
      },
    };

    // Stream answer
    const chatOptions = {
      messages: prepared.messages,
      temperature: options.temperature ?? prepared.company.temperature ?? 0.05,
      maxTokens: options.maxTokens ?? prepared.company.maxTokens ?? 1600,
      stream: true,
    };

    for await (const token of streamChatCompletion(chatOptions)) {
      yield { type: 'token', data: token };
    }

    // Final metadata
    yield {
      type: 'metadata',
      data: {
        totalLatencyMs: Date.now() - startTime,
        confidence: prepared.confidence,
        retrieval: prepared.retrieval,
        model: getConfiguredChatModel(),
        completed: true,
      },
    };

    // Update company query count
    await CompanyModel.findByIdAndUpdate(options.companyId, {
      $inc: { queryCount: 1 },
    });
  } catch (error) {
    logger.error('Error executing streaming RAG query', { error, options });
    throw new Error('Failed to execute streaming RAG query');
  }
}

// ============================================================================
// QUERY CACHING
// ============================================================================

export async function getCachedRAGResult(
  query: string,
  companyId: string
): Promise<RAGResult | null> {
  const cacheKey = `rag:${companyId}:${query.toLowerCase().trim()}`;
  const cached = await cache.get<RAGResult>(cacheKey);
  
  if (cached) {
    logger.info('Cache hit for RAG query', { companyId, query });
  }
  
  return cached;
}

export async function cacheRAGResult(
  query: string,
  companyId: string,
  result: RAGResult,
  ttlSeconds: number = 3600
): Promise<void> {
  const cacheKey = `rag:${companyId}:${query.toLowerCase().trim()}`;
  await cache.set(cacheKey, result, ttlSeconds);
  logger.info('Cached RAG result', { companyId, query, ttlSeconds });
}
