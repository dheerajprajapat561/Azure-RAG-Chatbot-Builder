// ============================================================================
// JOB WORKER — Background processor that polls the Redis queue and executes jobs.
// Handles document processing, ML training, and auto-retry with backoff.
// ============================================================================

import { dequeueJob, completeJob, failJob, Job } from './jobQueue';
import { DocumentModel } from '../models/Document';
import { logger } from '../config/logger';
import { io } from '../index';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8100';
let workerRunning = false;
let pollIntervalMs = 2000;

// ============================================================================
// JOB HANDLERS
// ============================================================================

async function handleDocumentProcess(payload: {
  documentId: string;
  companyId: string;
  fileName: string;
  mimeType: string;
  blobUrl: string;
}): Promise<void> {
  const { documentId, companyId } = payload;

  // Emit start event
  emitEvent(companyId, 'document:processing', { documentId, status: 'processing' });

  await DocumentModel.findByIdAndUpdate(documentId, { status: 'processing' });

  // Import dynamically to avoid circular deps
  const { extractTextFromDocument, chunkText } = await import('./documentProcessor');
  const { generateEmbeddings, hasAzureOpenAICredentials } = await import('./azureOpenAI');
  const { indexDocuments } = await import('./azureSearch');
  const { CompanyModel } = await import('../models/Company');
  const { v4: uuidv4 } = await import('uuid');

  // Fetch the document's blob data
  const { downloadDocument } = await import('./azureBlob');
  const buffer = await downloadDocument(payload.blobUrl);

  // Extract
  await DocumentModel.findByIdAndUpdate(documentId, { status: 'chunking' });
  emitEvent(companyId, 'document:status', { documentId, status: 'chunking' });

  const { text, pageCount } = await extractTextFromDocument(buffer, payload.mimeType);

  // Chunk
  const chunks = chunkText(text, { maxChunkSize: 1000, overlap: 100 });

  // Embed
  await DocumentModel.findByIdAndUpdate(documentId, { status: 'embedding' });
  emitEvent(companyId, 'document:status', { documentId, status: 'embedding' });

  const useVectorEmbeddings = hasAzureOpenAICredentials();
  const batchSize = 100;
  const searchDocuments: any[] = [];

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const texts = batch.map((c) => c.content);
    const embeddings = useVectorEmbeddings
      ? (await generateEmbeddings(texts)).embeddings
      : batch.map(() => undefined);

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
  }

  // Index
  await DocumentModel.findByIdAndUpdate(documentId, { status: 'indexing' });
  emitEvent(companyId, 'document:status', { documentId, status: 'indexing' });

  await indexDocuments(searchDocuments);

  // Done
  await DocumentModel.findByIdAndUpdate(documentId, {
    status: 'ready',
    chunkCount: chunks.length,
    processedAt: new Date(),
    lastIndexedAt: new Date(),
  });

  const doc = await DocumentModel.findById(documentId);
  const sizeMB = (doc?.sizeBytes || 0) / (1024 * 1024);
  await CompanyModel.findByIdAndUpdate(companyId, {
    $inc: { documentCount: 1, storageUsedMB: sizeMB },
  });

  emitEvent(companyId, 'document:ready', {
    documentId,
    status: 'ready',
    chunkCount: chunks.length,
    fileName: payload.fileName,
  });

  logger.info('Job worker: document processed', { documentId, chunks: chunks.length });
}

async function handleMLTrain(payload: {
  companyId: string;
  documentId: string;
  fileName: string;
  mimeType: string;
  blobUrl: string;
}): Promise<void> {
  const { companyId, documentId, fileName, mimeType } = payload;

  emitEvent(companyId, 'ml:training', { documentId, status: 'training' });

  // Download the file and send to ML service
  const { downloadDocument } = await import('./azureBlob');
  const buffer = await downloadDocument(payload.blobUrl);

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), fileName);
  form.append('companyId', companyId);
  form.append('documentId', documentId);

  const response = await fetch(`${ML_SERVICE_URL}/train/file`, {
    method: 'POST',
    body: form,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ML training failed (${response.status}): ${body}`);
  }

  emitEvent(companyId, 'ml:trained', { documentId, status: 'trained' });
  logger.info('Job worker: ML training completed', { documentId, companyId });
}

async function handleMLRetrain(payload: { companyId: string }): Promise<void> {
  const { companyId } = payload;

  emitEvent(companyId, 'ml:retraining', { status: 'retraining' });

  const response = await fetch(`${ML_SERVICE_URL}/train/company`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ companyId }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ML retrain failed (${response.status}): ${body}`);
  }

  emitEvent(companyId, 'ml:retrained', { status: 'retrained' });
  logger.info('Job worker: ML retrain completed', { companyId });
}

async function handleDocumentRetry(payload: { documentId: string; companyId: string }): Promise<void> {
  const { documentId, companyId } = payload;

  const doc = await DocumentModel.findById(documentId);
  if (!doc || doc.status !== 'error') return;

  logger.info('Job worker: retrying failed document', { documentId });
  emitEvent(companyId, 'document:retrying', { documentId, status: 'retrying' });

  await DocumentModel.findByIdAndUpdate(documentId, {
    status: 'processing',
    processingError: undefined,
  });

  // Re-trigger the processing via the ML service (it has the universal extractor)
  const { downloadDocument } = await import('./azureBlob');
  const buffer = await downloadDocument(doc.azureBlobUrl);

  await handleDocumentProcess({
    documentId,
    companyId,
    fileName: doc.originalName,
    mimeType: doc.mimeType,
    blobUrl: doc.azureBlobUrl,
  });
}

// ============================================================================
// JOB DISPATCHER
// ============================================================================

async function processJob(job: Job): Promise<void> {
  switch (job.type) {
    case 'document:process':
      await handleDocumentProcess(job.payload);
      break;
    case 'ml:train':
      await handleMLTrain(job.payload);
      break;
    case 'ml:retrain':
      await handleMLRetrain(job.payload);
      break;
    case 'document:retry':
      await handleDocumentRetry(job.payload);
      break;
    default:
      logger.warn('Unknown job type', { type: job.type });
  }
}

// ============================================================================
// WORKER LOOP
// ============================================================================

async function workerLoop(): Promise<void> {
  while (workerRunning) {
    try {
      const job = await dequeueJob();
      if (job) {
        logger.info('Processing job', { id: job.id, type: job.type, attempt: job.attempts });
        try {
          await processJob(job);
          await completeJob(job.id);
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : String(error);
          logger.error('Job failed', { id: job.id, type: job.type, error: errMsg });
          await failJob(job.id, errMsg);

          // Update document status if it's a document job
          if (job.type === 'document:process' || job.type === 'document:retry') {
            await DocumentModel.findByIdAndUpdate(job.payload.documentId, {
              status: 'error',
              processingError: errMsg,
            }).catch(() => {});
          }
        }
        // Process next immediately when there's work
        continue;
      }
    } catch (error) {
      logger.error('Worker loop error', { error });
    }

    // Wait before polling again
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
}

export function startWorker(intervalMs = 2000): void {
  if (workerRunning) return;
  workerRunning = true;
  pollIntervalMs = intervalMs;
  logger.info('Job worker started', { pollIntervalMs });
  workerLoop().catch((err) => {
    logger.error('Worker loop crashed', { error: err });
    workerRunning = false;
  });
}

export function stopWorker(): void {
  workerRunning = false;
  logger.info('Job worker stopping');
}

// ============================================================================
// SOCKET.IO EVENT EMITTER
// ============================================================================

function emitEvent(companyId: string, event: string, data: any): void {
  try {
    if (io) {
      io.to(`company:${companyId}`).emit(event, data);
      io.emit(event, { ...data, companyId });
    }
  } catch {
    // Socket.IO not ready yet — safe to ignore
  }
}
