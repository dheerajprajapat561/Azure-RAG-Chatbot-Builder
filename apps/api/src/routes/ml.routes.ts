// ============================================================================
// ML TRAINING ROUTES
// Proxy and callback routes for the Python ML training service.
// ============================================================================

import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { DocumentModel } from '../models/Document';
import { logger } from '../config/logger';

const router = Router();

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8100';

// ============================================================================
// RETRAIN ALL DOCUMENTS FOR A COMPANY
// ============================================================================

router.post(
  '/:companyId/retrain',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;

    const response = await fetch(`${ML_SERVICE_URL}/train/company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId }),
    });

    const data = await response.json();

    res.json({
      success: response.ok,
      data,
    });
  })
);

router.delete(
  '/:companyId/model',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;

    const response = await fetch(`${ML_SERVICE_URL}/model/${companyId}`, {
      method: 'DELETE',
    });

    const data: any = await response.json();

    res.json({
      success: response.ok,
      data: data.data || data,
    });
  })
);

// ============================================================================
// GET TRAINING STATUS FOR A COMPANY
// ============================================================================

router.get(
  '/:companyId/status',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;

    const response = await fetch(`${ML_SERVICE_URL}/status/${companyId}`);
    const data: any = await response.json();

    res.json({
      success: response.ok,
      data: data.data || data,
    });
  })
);

// ============================================================================
// SEARCH THE ML INDEX DIRECTLY
// ============================================================================

router.post(
  '/:companyId/search',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { query, topK = 10 } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_QUERY', message: 'query is required', statusCode: 400 },
      });
    }

    const response = await fetch(`${ML_SERVICE_URL}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId, query, topK }),
    });

    const data: any = await response.json();

    res.json({
      success: response.ok,
      data: data.data || data,
    });
  })
);

// ============================================================================
// ML SERVICE HEALTH CHECK
// ============================================================================

router.get(
  '/health',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      const response = await fetch(`${ML_SERVICE_URL}/health`);
      const data = await response.json();

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      res.json({
        success: false,
        data: {
          status: 'unreachable',
          error: error instanceof Error ? error.message : 'ML service is not running',
        },
      });
    }
  })
);

// ============================================================================
// CALLBACK: ML service notifies us that training finished
// ============================================================================

router.post(
  '/training-complete',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId, documentId, status, totalChunks, embeddingModel, durationSeconds, error } = req.body;

    logger.info('ML training callback received', {
      companyId,
      documentId,
      status,
      totalChunks,
      durationSeconds,
    });

    if (documentId) {
      await DocumentModel.findByIdAndUpdate(documentId, {
        $set: {
          'mlTraining.status': status,
          'mlTraining.totalChunks': totalChunks,
          'mlTraining.embeddingModel': embeddingModel,
          'mlTraining.durationSeconds': durationSeconds,
          'mlTraining.error': error || null,
          'mlTraining.completedAt': new Date(),
        },
      });
    }

    res.json({ success: true });
  })
);

// ============================================================================
// LIST SUPPORTED FORMATS
// ============================================================================

router.get(
  '/formats',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      const response = await fetch(`${ML_SERVICE_URL}/formats`);
      const data = await response.json();
      res.json({ success: true, data });
    } catch {
      res.json({
        success: true,
        data: {
          formats: [
            { extension: '.pdf', description: 'PDF documents' },
            { extension: '.docx', description: 'Microsoft Word' },
            { extension: '.xlsx', description: 'Microsoft Excel' },
            { extension: '.pptx', description: 'Microsoft PowerPoint' },
            { extension: '.csv', description: 'CSV files' },
            { extension: '.json', description: 'JSON files' },
            { extension: '.html', description: 'HTML pages' },
            { extension: '.rtf', description: 'Rich Text Format' },
            { extension: '.txt', description: 'Plain text' },
            { extension: '.md', description: 'Markdown' },
            { extension: '.png/.jpg', description: 'Images (OCR)' },
          ],
        },
      });
    }
  })
);

export default router;
