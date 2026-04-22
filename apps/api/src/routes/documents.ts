// ============================================================================
// DOCUMENT ROUTES
// ============================================================================

import { Router, Request, Response } from 'express';
import multer from 'multer';
import { asyncHandler } from '../middleware/errorHandler';
import { uploadRateLimiter } from '../middleware/rateLimiter';
import { processDocument, deleteDocumentWithChunks } from '../services/documentProcessor';
import { DocumentModel } from '../models/Document';
import { logger } from '../config/logger';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: (parseInt(process.env.MAX_DOCUMENT_SIZE_MB || '100')) * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.ms-powerpoint',
      'application/msword',
      'text/plain',
      'text/markdown',
      'text/csv',
      'text/tab-separated-values',
      'text/html',
      'application/json',
      'application/rtf',
      'text/rtf',
      'image/png',
      'image/jpeg',
      'image/tiff',
      'image/webp',
      'image/bmp',
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Supported: PDF, DOCX, XLSX, PPTX, CSV, JSON, HTML, RTF, TXT, MD, and images.') as any);
    }
  },
});

// ============================================================================
// UPLOAD DOCUMENT
// ============================================================================

router.post(
  '/:companyId/upload',
  uploadRateLimiter,
  upload.single('file'),
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { userId } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_FILE',
          message: 'No file uploaded',
          statusCode: 400,
        },
      });
    }

    const documentId = await processDocument({
      companyId,
      fileName: req.file.originalname,
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      uploadedBy: userId || 'anonymous',
    });

    res.json({
      success: true,
      data: {
        documentId,
        fileName: req.file.originalname,
        sizeBytes: req.file.size,
        status: 'processing',
      },
    });
  })
);

// ============================================================================
// GET DOCUMENTS
// ============================================================================

router.get(
  '/:companyId',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { page = 1, pageSize = 20, status } = req.query;

    const filter: any = { companyId };
    if (status) {
      filter.status = status;
    }

    const documents = await DocumentModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(pageSize))
      .skip((Number(page) - 1) * Number(pageSize));

    const total = await DocumentModel.countDocuments(filter);

    res.json({
      success: true,
      data: {
        items: documents.map((d) => d.toJSON()),
        total,
        page: Number(page),
        pageSize: Number(pageSize),
        hasMore: total > Number(page) * Number(pageSize),
      },
    });
  })
);

// ============================================================================
// GET DOCUMENT BY ID
// ============================================================================

router.get(
  '/:companyId/:documentId',
  asyncHandler(async (req: Request, res: Response) => {
    const { documentId } = req.params;

    const document = await DocumentModel.findById(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found',
          statusCode: 404,
        },
      });
    }

    res.json({
      success: true,
      data: document.toJSON(),
    });
  })
);

// ============================================================================
// DELETE DOCUMENT
// ============================================================================

router.delete(
  '/:documentId',
  asyncHandler(async (req: Request, res: Response) => {
    const { documentId } = req.params;

    await deleteDocumentWithChunks(documentId);

    res.json({
      success: true,
      data: { documentId, deleted: true },
    });
  })
);

// ============================================================================
// UPDATE DOCUMENT METADATA
// ============================================================================

router.patch(
  '/:documentId',
  asyncHandler(async (req: Request, res: Response) => {
    const { documentId } = req.params;
    const { tags, category } = req.body;

    const document = await DocumentModel.findByIdAndUpdate(
      documentId,
      { tags, category },
      { new: true }
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found',
          statusCode: 404,
        },
      });
    }

    res.json({
      success: true,
      data: document.toJSON(),
    });
  })
);

export default router;
