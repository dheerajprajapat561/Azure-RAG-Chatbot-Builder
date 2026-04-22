// ============================================================================
// ANALYTICS ROUTES
// ============================================================================

import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { CompanyModel } from '../models/Company';
import { DocumentModel } from '../models/Document';
import { ConversationModel } from '../models/Conversation';
import { isDatabaseConnected } from '../config/database';

const router = Router();

// ============================================================================
// GET COMPANY ANALYTICS
// ============================================================================

router.get(
  '/:companyId',
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Database is unavailable. Connect MongoDB to use this endpoint.',
          statusCode: 503,
        },
      });
    }

    const { companyId } = req.params;

    const company = await CompanyModel.findById(companyId);
    if (!company) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'COMPANY_NOT_FOUND',
          message: 'Company not found',
          statusCode: 404,
        },
      });
    }

    // Get document stats
    const documentCount = await DocumentModel.countDocuments({ companyId });
    const documentsReady = await DocumentModel.countDocuments({
      companyId,
      status: 'ready',
    });
    const documentsProcessing = await DocumentModel.countDocuments({
      companyId,
      status: { $in: ['processing', 'chunking', 'embedding', 'indexing'] },
    });

    // Get conversation stats
    const conversationCount = await ConversationModel.countDocuments({
      companyId,
    });
    const avgRating = await ConversationModel.aggregate([
      { $match: { companyId, rating: { $exists: true } } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } },
    ]);

    res.json({
      success: true,
      data: {
        company: {
          name: company.name,
          plan: company.plan,
          documentCount: company.documentCount,
          queryCount: company.queryCount,
          storageUsedMB: company.storageUsedMB,
        },
        documents: {
          total: documentCount,
          ready: documentsReady,
          processing: documentsProcessing,
        },
        conversations: {
          total: conversationCount,
          avgRating: avgRating[0]?.avgRating || null,
        },
      },
    });
  })
);

export default router;
