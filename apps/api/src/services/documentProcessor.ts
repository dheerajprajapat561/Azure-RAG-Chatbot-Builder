// ============================================================================
// DOCUMENT PROCESSING SERVICE
// Handles document upload, chunking, embedding, and indexing
// ============================================================================

import { DocumentAnalysisClient, AzureKeyCredential } from '@azure/ai-form-recognizer';
import { PDFParse } from 'pdf-parse';
import { uploadDocument } from './azureBlob';
import { generateEmbeddings, hasAzureOpenAICredentials } from './azureOpenAI';
import { indexDocuments, SearchDocument } from './azureSearch';
import { DocumentModel } from '../models/Document';
import { CompanyModel } from '../models/Company';
import { logger } from '../config/logger';
import { v4 as uuidv4 } from 'uuid';

let docClient: DocumentAnalysisClient | null = null;

async function extractPdfTextLocally(buffer: Buffer): Promise<{ text: string; pageCount?: number }> {
  const parser = new PDFParse({ data: buffer });

  try {
    const parsed = await parser.getText();
    const text = parsed.text?.trim() || '';

    if (!text) {
      throw new Error('Local PDF parser returned no text');
    }

    return {
      text,
      pageCount: parsed.total,
    };
  } finally {
    await parser.destroy();
  }
}

function getDocClient(): DocumentAnalysisClient {
  if (docClient) return docClient;

  const endpoint =
    process.env.AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT ||
    process.env.AZURE_DOC_INTELLIGENCE_ENDPOINT;
  const apiKey =
    process.env.AZURE_DOCUMENT_INTELLIGENCE_KEY ||
    process.env.AZURE_DOC_INTELLIGENCE_API_KEY ||
    process.env.AZURE_DOCUMENT_INTELLIGENCE_API_KEY;

  if (!endpoint || !apiKey || endpoint.includes('YOUR_') || apiKey.includes('YOUR_')) {
    throw new Error(
      'Azure Document Intelligence credentials not configured. Please set AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT and AZURE_DOCUMENT_INTELLIGENCE_KEY, or the legacy AZURE_DOC_INTELLIGENCE_ENDPOINT and AZURE_DOC_INTELLIGENCE_API_KEY, in your .env file.'
    );
  }

  docClient = new DocumentAnalysisClient(
    endpoint,
    new AzureKeyCredential(apiKey)
  );

  return docClient;
}

// ============================================================================
// TEXT EXTRACTION
// ============================================================================

export async function extractTextFromDocument(
  buffer: Buffer,
  mimeType: string
): Promise<{ text: string; pageCount?: number }> {
  try {
    logger.info('Extracting text from document', { mimeType });

    // For text files, direct extraction
    if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      return {
        text: buffer.toString('utf-8'),
      };
    }

    // For PDFs, try Azure first and fall back to a local parser.
    if (mimeType === 'application/pdf') {
      try {
        const client = getDocClient();
        const poller = await client.beginAnalyzeDocument('prebuilt-read', buffer);
        const result = await poller.pollUntilDone();
        const text = result.content?.trim() || '';

        if (!text) {
          throw new Error('Azure Document Intelligence returned no text');
        }

        const pageCount = result.pages?.length;

        logger.info('PDF text extracted with Azure Document Intelligence', {
          textLength: text.length,
          pageCount,
        });

        return { text, pageCount };
      } catch (azureError) {
        logger.warn('Azure PDF extraction failed, falling back to local parser', {
          mimeType,
          error: azureError instanceof Error ? azureError.message : azureError,
        });

        const localResult = await extractPdfTextLocally(buffer);

        logger.info('PDF text extracted with local parser fallback', {
          textLength: localResult.text.length,
          pageCount: localResult.pageCount,
        });

        return localResult;
      }
    }

    // For DOCX and other non-plain-text formats, use Azure Document Intelligence.
    const client = getDocClient();
    const poller = await client.beginAnalyzeDocument('prebuilt-read', buffer);
    const result = await poller.pollUntilDone();

    const text = result.content?.trim() || '';
    if (!text) {
      throw new Error('Azure Document Intelligence returned no text');
    }

    const pageCount = result.pages?.length;

    logger.info('Text extracted successfully', {
      textLength: text.length,
      pageCount,
    });

    return { text, pageCount };
  } catch (error) {
    logger.error('Error extracting text', { error, mimeType });
    const reason = error instanceof Error ? error.message : 'Unknown extraction error';
    throw new Error(`Failed to extract text from document: ${reason}`);
  }
}

// ============================================================================
// SEMANTIC CHUNKING
// ============================================================================

export interface DocumentChunk {
  content: string;
  chunkIndex: number;
  pageNumber?: number;
  metadata: Record<string, any>;
}

export function chunkText(
  text: string,
  options: {
    maxChunkSize?: number;
    overlap?: number;
    pageNumber?: number;
  } = {}
): DocumentChunk[] {
  const maxChunkSize = options.maxChunkSize || 1000; // characters
  const overlap = options.overlap || 100;

  const chunks: DocumentChunk[] = [];
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

  let currentChunk = '';
  let chunkIndex = 0;

  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length > maxChunkSize && currentChunk.length > 0) {
      // Save current chunk
      chunks.push({
        content: currentChunk.trim(),
        chunkIndex: chunkIndex++,
        pageNumber: options.pageNumber,
        metadata: {
          length: currentChunk.length,
        },
      });

      // Start new chunk with overlap
      const words = currentChunk.split(' ');
      const overlapWords = words.slice(-Math.floor(overlap / 5)); // Approximate overlap
      currentChunk = overlapWords.join(' ') + ' ' + sentence;
    } else {
      currentChunk += ' ' + sentence;
    }
  }

  // Add final chunk
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk.trim(),
      chunkIndex: chunkIndex++,
      pageNumber: options.pageNumber,
      metadata: {
        length: currentChunk.length,
      },
    });
  }

  logger.info('Text chunked', {
    originalLength: text.length,
    chunksCreated: chunks.length,
  });

  return chunks;
}

// ============================================================================
// FULL DOCUMENT PROCESSING PIPELINE
// ============================================================================

export interface ProcessDocumentOptions {
  companyId: string;
  fileName: string;
  buffer: Buffer;
  mimeType: string;
  uploadedBy: string;
}

export async function processDocument(
  options: ProcessDocumentOptions
): Promise<string> {
  const startTime = Date.now();

  try {
    logger.info('Starting document processing', {
      companyId: options.companyId,
      fileName: options.fileName,
      sizeBytes: options.buffer.length,
    });

    // 1. Upload to Blob Storage
    const { blobUrl, blobName } = await uploadDocument({
      companyId: options.companyId,
      fileName: options.fileName,
      buffer: options.buffer,
      contentType: options.mimeType,
    });

    // 2. Create document record
    const document = await DocumentModel.create({
      companyId: options.companyId,
      fileName: blobName,
      originalName: options.fileName,
      mimeType: options.mimeType,
      sizeBytes: options.buffer.length,
      status: 'processing',
      azureBlobUrl: blobUrl,
      azureBlobContainer: process.env.AZURE_STORAGE_CONTAINER_NAME || 'documents',
      uploadedBy: options.uploadedBy,
    });

    const documentId = document._id.toString();

    // Process async to avoid blocking
    processDocumentAsync(documentId, options.buffer, options.mimeType, options.companyId)
      .catch((error) => {
        logger.error('Async document processing failed', { error, documentId });
      });

    logger.info('Document uploaded successfully', {
      documentId,
      latencyMs: Date.now() - startTime,
    });

    return documentId;
  } catch (error) {
    logger.error('Error processing document', { error, options });
    throw new Error('Failed to process document');
  }
}

// ============================================================================
// ASYNC PROCESSING (Background)
// ============================================================================

async function processDocumentAsync(
  documentId: string,
  buffer: Buffer,
  mimeType: string,
  companyId: string
): Promise<void> {
  try {
    // Update status
    await DocumentModel.findByIdAndUpdate(documentId, {
      status: 'chunking',
    });

    // 3. Extract text
    const { text, pageCount } = await extractTextFromDocument(buffer, mimeType);

    // 4. Chunk text
    const chunks = chunkText(text, {
      maxChunkSize: 1000,
      overlap: 100,
    });

    // Update status
    await DocumentModel.findByIdAndUpdate(documentId, {
      status: 'embedding',
    });

    const useVectorEmbeddings = hasAzureOpenAICredentials();

    if (!useVectorEmbeddings) {
      logger.warn('Azure OpenAI embeddings not configured, indexing documents without vectors', {
        documentId,
        companyId,
      });
    }

    // 5. Generate embeddings in batches when available
    const batchSize = 100;
    const searchDocuments: SearchDocument[] = [];

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const texts = batch.map((chunk) => chunk.content);
      const embeddings = useVectorEmbeddings
        ? (await generateEmbeddings(texts)).embeddings
        : batch.map(() => undefined);

      // Create search documents
      for (let j = 0; j < batch.length; j++) {
        searchDocuments.push({
          id: uuidv4(),
          documentId,
          companyId,
          content: batch[j].content,
          embedding: embeddings[j],
          chunkIndex: batch[j].chunkIndex,
          fileName: undefined,
          pageNumber: batch[j].pageNumber,
          metadata: batch[j].metadata,
          createdAt: new Date(),
        });
      }

      if (useVectorEmbeddings) {
        logger.info('Generated embeddings for batch', {
          documentId,
          batchStart: i,
          batchSize: batch.length,
        });
      }
    }

    // Update status
    await DocumentModel.findByIdAndUpdate(documentId, {
      status: 'indexing',
    });

    // 6. Index to Azure AI Search
    await indexDocuments(searchDocuments);

    // 7. Update document status
    await DocumentModel.findByIdAndUpdate(documentId, {
      status: 'ready',
      chunkCount: chunks.length,
      processedAt: new Date(),
      lastIndexedAt: new Date(),
    });

    // 8. Update company stats
    const sizeMB = buffer.length / (1024 * 1024);
    await CompanyModel.findByIdAndUpdate(companyId, {
      $inc: {
        documentCount: 1,
        storageUsedMB: sizeMB,
      },
    });

    logger.info('Document processing completed', {
      documentId,
      chunks: chunks.length,
    });

    // 9. Trigger ML training service (non-blocking)
    triggerMLTraining(companyId, documentId, buffer, mimeType).catch((err) => {
      logger.warn('ML training trigger failed (non-critical)', {
        documentId,
        error: err instanceof Error ? err.message : err,
      });
    });
  } catch (error) {
    logger.error('Error in async document processing', {
      error,
      documentId,
    });

    await DocumentModel.findByIdAndUpdate(documentId, {
      status: 'error',
      processingError: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

// ============================================================================
// DELETE DOCUMENT
// ============================================================================

import { deleteDocumentChunks } from './azureSearch';
import { deleteDocument as deleteBlobDocument } from './azureBlob';

export async function deleteDocumentWithChunks(documentId: string): Promise<void> {
  try {
    const document = await DocumentModel.findById(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    // Delete from search index
    await deleteDocumentChunks(documentId);

    // Delete from blob storage
    await deleteBlobDocument(document.fileName);

    // Delete from database
    await DocumentModel.findByIdAndDelete(documentId);

    // Update company stats
    const sizeMB = document.sizeBytes / (1024 * 1024);
    await CompanyModel.findByIdAndUpdate(document.companyId, {
      $inc: {
        documentCount: -1,
        storageUsedMB: -sizeMB,
      },
    });

    logger.info('Document deleted successfully', { documentId });
  } catch (error) {
    logger.error('Error deleting document', { error, documentId });
    throw new Error('Failed to delete document');
  }
}

// ============================================================================
// ML TRAINING SERVICE INTEGRATION
// ============================================================================

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8100';

async function triggerMLTraining(
  companyId: string,
  documentId: string,
  buffer: Buffer,
  mimeType: string,
): Promise<void> {
  const doc = await DocumentModel.findById(documentId);
  if (!doc) return;

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), doc.originalName || 'document');
  form.append('companyId', companyId);
  form.append('documentId', documentId);

  const response = await fetch(`${ML_SERVICE_URL}/train/file`, {
    method: 'POST',
    body: form,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ML service responded ${response.status}: ${body}`);
  }

  logger.info('ML training triggered', { documentId, companyId });
}
