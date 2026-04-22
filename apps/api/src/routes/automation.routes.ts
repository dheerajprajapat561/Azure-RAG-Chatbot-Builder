// ============================================================================
// AUTOMATION ROUTES
// Batch upload, queue management, scheduler control, auto-retry.
// ============================================================================

import { Router, Request, Response } from 'express';
import multer from 'multer';
import { asyncHandler } from '../middleware/errorHandler';
import { processDocument } from '../services/documentProcessor';
import { DocumentModel } from '../models/Document';
import { enqueueJob, getQueueStats, retryAllFailed } from '../services/jobQueue';
import { getSchedulerStatus } from '../services/scheduler';
import { logger } from '../config/logger';
import { isDatabaseConnected } from '../config/database';

const router = Router();

function databaseUnavailable(res: Response) {
  return res.status(503).json({
    success: false,
    error: {
      code: 'DB_UNAVAILABLE',
      message: 'Database is unavailable. Connect MongoDB to use this endpoint.',
      statusCode: 503,
    },
  });
}

// Batch upload: accept up to 20 files
const batchUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: (parseInt(process.env.MAX_DOCUMENT_SIZE_MB || '100')) * 1024 * 1024,
    files: 20,
  },
});

// ============================================================================
// BATCH UPLOAD — Upload multiple files at once
// ============================================================================

router.post(
  '/:companyId/batch-upload',
  batchUpload.array('files', 20),
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { userId } = req.body;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_FILES', message: 'No files uploaded', statusCode: 400 },
      });
    }

    logger.info('Batch upload started', { companyId, fileCount: files.length });

    const results: { fileName: string; documentId?: string; status: string; error?: string }[] = [];

    for (const file of files) {
      try {
        const documentId = await processDocument({
          companyId,
          fileName: file.originalname,
          buffer: file.buffer,
          mimeType: file.mimetype,
          uploadedBy: userId || 'anonymous',
        });

        results.push({
          fileName: file.originalname,
          documentId,
          status: 'processing',
        });
      } catch (error) {
        results.push({
          fileName: file.originalname,
          status: 'error',
          error: error instanceof Error ? error.message : 'Upload failed',
        });
      }
    }

    const succeeded = results.filter((r) => r.status === 'processing').length;
    const failed = results.filter((r) => r.status === 'error').length;

    res.json({
      success: true,
      data: {
        total: files.length,
        succeeded,
        failed,
        results,
      },
    });
  })
);

// ============================================================================
// RETRY FAILED DOCUMENT — Manually retry a single failed document
// ============================================================================

router.post(
  '/retry/:documentId',
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return databaseUnavailable(res);
    }

    const { documentId } = req.params;
    const doc = await DocumentModel.findById(documentId);

    if (!doc) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Document not found', statusCode: 404 },
      });
    }

    if (doc.status !== 'error') {
      return res.status(400).json({
        success: false,
        error: { code: 'NOT_FAILED', message: 'Document is not in error state', statusCode: 400 },
      });
    }

    const jobId = await enqueueJob('document:retry', {
      documentId,
      companyId: doc.companyId,
    }, { maxAttempts: 3 });

    await DocumentModel.findByIdAndUpdate(documentId, {
      status: 'processing',
      processingError: undefined,
    });

    res.json({
      success: true,
      data: { documentId, jobId, status: 'retrying' },
    });
  })
);

// ============================================================================
// RETRY ALL FAILED — Retry all permanently failed jobs
// ============================================================================

router.post(
  '/retry-all-failed',
  asyncHandler(async (_req: Request, res: Response) => {
    const count = await retryAllFailed();
    res.json({
      success: true,
      data: { retriedCount: count },
    });
  })
);

// ============================================================================
// QUEUE STATS — Get current queue statistics
// ============================================================================

router.get(
  '/queue/stats',
  asyncHandler(async (_req: Request, res: Response) => {
    const stats = await getQueueStats();
    res.json({ success: true, data: stats });
  })
);

// ============================================================================
// SCHEDULER STATUS — Get scheduler info
// ============================================================================

router.get(
  '/scheduler/status',
  asyncHandler(async (_req: Request, res: Response) => {
    const status = getSchedulerStatus();
    res.json({ success: true, data: status });
  })
);

// ============================================================================
// AUTO-RETRY FAILED DOCUMENTS — Trigger immediate retry sweep
// ============================================================================

router.post(
  '/auto-retry',
  asyncHandler(async (_req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return databaseUnavailable(res);
    }

    const failedDocs = await DocumentModel.find({
      status: 'error',
      updatedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }).limit(50);

    let queued = 0;
    for (const doc of failedDocs) {
      await enqueueJob('document:retry', {
        documentId: doc._id.toString(),
        companyId: doc.companyId,
      }, { maxAttempts: 3 });
      queued++;
    }

    res.json({
      success: true,
      data: { failedFound: failedDocs.length, queued },
    });
  })
);

// ============================================================================
// SYSTEM HEALTH — Aggregated health of all services
// ============================================================================

router.get(
  '/health',
  asyncHandler(async (_req: Request, res: Response) => {
    const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8100';
    const databaseConnected = isDatabaseConnected();

    const [queueStats, schedulerStatus, mlHealth] = await Promise.all([
      getQueueStats(),
      Promise.resolve(getSchedulerStatus()),
      fetch(`${ML_SERVICE_URL}/health`, { signal: AbortSignal.timeout(3000) })
        .then((r) => r.json())
        .catch(() => ({ status: 'unreachable' })),
    ]);

    let failedDocCount = 0;
    let processingDocCount = 0;

    if (databaseConnected) {
      failedDocCount = await DocumentModel.countDocuments({ status: 'error' });
      processingDocCount = await DocumentModel.countDocuments({
        status: { $in: ['processing', 'chunking', 'embedding', 'indexing'] },
      });
    }

    res.json({
      success: true,
      data: {
        api: { status: 'ok', uptime: process.uptime() },
        database: {
          status: databaseConnected ? 'ok' : 'unavailable',
        },
        ml: mlHealth,
        queue: queueStats,
        scheduler: schedulerStatus,
        documents: {
          failed: failedDocCount,
          processing: processingDocCount,
        },
      },
    });
  })
);

export default router;
