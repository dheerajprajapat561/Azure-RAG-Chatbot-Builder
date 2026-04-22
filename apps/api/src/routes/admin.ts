// ============================================================================
// ADMIN ROUTES
// ============================================================================

import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { CompanyModel } from '../models/Company';
import { isDatabaseConnected } from '../config/database';

const router = Router();

// ============================================================================
// RE-INDEX COMPANY DOCUMENTS
// ============================================================================

router.post(
  '/reindex/:companyId',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;

    // TODO: Implement re-indexing logic
    // This would trigger a background job to re-index all documents

    res.json({
      success: true,
      data: { companyId, status: 'reindexing_started' },
    });
  })
);

// ============================================================================
// GET USAGE STATS
// ============================================================================

router.get(
  '/usage/:companyId',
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

    res.json({
      success: true,
      data: {
        documentCount: company.documentCount,
        queryCount: company.queryCount,
        storageUsedMB: company.storageUsedMB,
        plan: company.plan,
      },
    });
  })
);

export default router;
