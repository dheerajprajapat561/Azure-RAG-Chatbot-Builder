// ============================================================================
// AZURE OPENAI SERVICE
// ============================================================================

import { OpenAIClient, AzureKeyCredential } from '@azure/openai';
import { logger } from '../config/logger';
import { groqService } from './groq.service';

let client: OpenAIClient | null = null;

export function hasAzureOpenAICredentials(): boolean {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;

  return Boolean(
    endpoint &&
    apiKey &&
    !endpoint.includes('YOUR_') &&
    !apiKey.includes('YOUR_')
  );
}

function getClient(): OpenAIClient {
  if (client) return client;

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;

  if (!hasAzureOpenAICredentials() || !endpoint || !apiKey) {
    throw new Error(
      'Azure OpenAI credentials not configured. Please set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY in your .env file.'
    );
  }

  client = new OpenAIClient(
    endpoint,
    new AzureKeyCredential(apiKey),
  );

  return client;
}

const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o';
const embeddingDeployment = process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT || 'text-embedding-3-large';

// ============================================================================
// EMBEDDINGS
// ============================================================================

export async function generateEmbeddings(
  texts: string | string[]
): Promise<{ embeddings: number[][]; tokensUsed: number }> {
  if (!hasAzureOpenAICredentials()) {
    throw new Error('Azure OpenAI embeddings are not configured');
  }

  try {
    const input = Array.isArray(texts) ? texts : [texts];
    const azureClient = getClient();

    const response = await azureClient.getEmbeddings(embeddingDeployment, input);

    const embeddings = response.data.map((item: any) => item.embedding);
    const tokensUsed = response.usage?.totalTokens || 0;

    logger.info('Generated embeddings', {
      count: embeddings.length,
      tokensUsed,
      dimensions: embeddings[0]?.length,
    });

    return { embeddings, tokensUsed };
  } catch (error) {
    logger.error('Error generating embeddings', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
    });
    throw new Error(
      error instanceof Error ? `Failed to generate embeddings: ${error.message}` : 'Failed to generate embeddings'
    );
  }
}

// ============================================================================
// CHAT COMPLETIONS
// ============================================================================

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface RAGPromptOptions {
  conversationHistory?: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
  retrievalQuery?: string;
}

export function getConfiguredChatModel(): string {
  return hasAzureOpenAICredentials() ? deploymentName : groqService.getModel();
}

export async function generateChatCompletion(
  options: ChatCompletionOptions
): Promise<{
  content: string;
  tokensUsed: number;
  model: string;
}> {
  if (!hasAzureOpenAICredentials()) {
    const completion = await groqService.chat(options.messages, {
      temperature: options.temperature,
      maxTokens: options.maxTokens,
    });

    const content = completion.choices?.[0]?.message?.content || '';

    return {
      content,
      tokensUsed: completion.usage?.total_tokens || 0,
      model: groqService.getModel(),
    };
  }

  try {
    const azureClient = getClient();
    const response = await azureClient.getChatCompletions(
      deploymentName,
      options.messages,
      {
        temperature: options.temperature ?? 0.1,
        maxTokens: options.maxTokens ?? 2000,
      }
    );

    const content = response.choices[0]?.message?.content || '';
    const tokensUsed = response.usage?.totalTokens || 0;

    logger.info('Generated chat completion', {
      tokensUsed,
      promptTokens: response.usage?.promptTokens,
      completionTokens: response.usage?.completionTokens,
    });

    return {
      content,
      tokensUsed,
      model: deploymentName,
    };
  } catch (error) {
    logger.error('Error generating chat completion', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
    });
    throw new Error(
      error instanceof Error ? `Failed to generate chat completion: ${error.message}` : 'Failed to generate chat completion'
    );
  }
}

// ============================================================================
// STREAMING CHAT COMPLETIONS
// ============================================================================

export async function* streamChatCompletion(
  options: ChatCompletionOptions
): AsyncGenerator<string, void, unknown> {
  if (!hasAzureOpenAICredentials()) {
    const stream = await groqService.streamChat(options.messages, {
      temperature: options.temperature,
      maxTokens: options.maxTokens,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        yield delta;
      }
    }

    logger.info('Completed Groq streaming chat completion');
    return;
  }

  try {
    const azureClient = getClient();
    const events = await azureClient.streamChatCompletions(
      deploymentName,
      options.messages,
      {
        temperature: options.temperature ?? 0.1,
        maxTokens: options.maxTokens ?? 2000,
      }
    );

    for await (const event of events) {
      const delta = event.choices[0]?.delta?.content;
      if (delta) {
        yield delta;
      }
    }

    logger.info('Completed streaming chat completion');
  } catch (error) {
    logger.error('Error streaming chat completion', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
    });
    throw new Error(
      error instanceof Error ? `Failed to stream chat completion: ${error.message}` : 'Failed to stream chat completion'
    );
  }
}

// ============================================================================
// RAG PROMPT GENERATION
// ============================================================================

export function generateRAGPrompt(
  question: string,
  context: string,
  companyName?: string,
  customInstructions?: string,
  options: RAGPromptOptions = {}
): ChatMessage[] {
  const conversationHistory = options.conversationHistory && options.conversationHistory.length > 0
    ? options.conversationHistory
        .slice(-6)
        .map((message) => `${message.role === 'assistant' ? 'Assistant' : 'User'}: ${message.content}`)
        .join('\n')
    : 'No prior conversation.';

  const systemPrompt = [
    `You are ${companyName ? companyName + "'s" : 'a'} AI assistant.`,
    'Answer using only the retrieved context and the recent conversation when it is consistent with the retrieved context.',
    'Do not invent facts, policies, pricing, or capabilities that are not supported by the retrieved context.',
    'When you use retrieved facts, cite them inline using [Source 1], [Source 2], etc.',
    'If the retrieved context is incomplete or missing, say so clearly and ask one brief clarifying follow-up when useful.',
    'Keep the answer direct, accurate, and concise.',
    customInstructions?.trim() || '',
  ]
    .filter(Boolean)
    .join(' ');

  return [
    {
      role: 'system',
      content: systemPrompt,
    },
    {
      role: 'user',
      content: [
        `Recent conversation:\n${conversationHistory}`,
        `Retrieval query: ${options.retrievalQuery || question}`,
        `Retrieved context:\n\n${context}`,
        `Current user question: ${question}`,
      ].join('\n\n'),
    },
  ];
}
