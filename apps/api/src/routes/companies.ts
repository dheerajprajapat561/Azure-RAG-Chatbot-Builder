// ============================================================================
// COMPANY ROUTES
// ============================================================================

import { Router, Request, Response } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { CompanyModel } from '../models/Company';
import { ConversationModel, ChatMessageModel } from '../models/Conversation';
import { logger } from '../config/logger';
import { isDatabaseConnected } from '../config/database';
import { DocumentModel } from '../models/Document';
import { deleteDocumentWithChunks } from '../services/documentProcessor';

const router = Router();
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8100';

function isDevFallbackEnabled() {
  const flag = process.env.AUTH_DEV_FALLBACK;
  const enabledByDefault = process.env.NODE_ENV !== 'production';
  return flag ? flag.toLowerCase() === 'true' : enabledByDefault;
}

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

async function buildUniqueSlug(baseName: string) {
  const baseSlug = baseName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'chatbot';
  let slug = baseSlug;
  let suffix = 1;

  while (await CompanyModel.exists({ slug })) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  return slug;
}

async function findAccessibleCompany(companyId: string, userId: string) {
  return CompanyModel.findOne({
    _id: companyId,
    $or: [{ ownerId: userId }, { 'members.userId': userId }],
  });
}

// ============================================================================
// CREATE COMPANY
// ============================================================================

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return databaseUnavailable(res);
    }

    const authReq = req as AuthenticatedRequest;
    const { name } = req.body;
    const ownerId = authReq.authUser?.id;

    if (!name || !ownerId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_FIELDS',
          message: 'Name and ownerId are required',
          statusCode: 400,
        },
      });
    }

    const slug = await buildUniqueSlug(String(name));

    const company = await CompanyModel.create({
      name,
      slug,
      ownerId,
      members: [{ userId: ownerId, role: 'owner', addedAt: new Date() }],
    });

    res.json({
      success: true,
      data: company.toJSON(),
    });
  })
);

// ============================================================================
// GET COMPANY
// ============================================================================

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      if (isDevFallbackEnabled()) {
        return res.json({ success: true, data: [] });
      }
      return databaseUnavailable(res);
    }

    const authReq = req as AuthenticatedRequest;
    const userId = authReq.authUser?.id;

    const companies = await CompanyModel.find({
      $or: [{ ownerId: userId }, { 'members.userId': userId }],
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: companies.map((company) => company.toJSON()),
    });
  })
);

// ============================================================================
// GET COMPANY
// ============================================================================

router.get(
  '/:companyId',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return databaseUnavailable(res);
    }

    const authReq = req as AuthenticatedRequest;
    const { companyId } = req.params;

    const company = await findAccessibleCompany(companyId, authReq.authUser!.id);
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
      data: company.toJSON(),
    });
  })
);

// ============================================================================
// UPDATE COMPANY
// ============================================================================

router.patch(
  '/:companyId',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return databaseUnavailable(res);
    }

    const authReq = req as AuthenticatedRequest;
    const { companyId } = req.params;
    const updates = req.body;

    const company = await findAccessibleCompany(companyId, authReq.authUser!.id);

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

    Object.assign(company, updates);
    await company.save();

    res.json({
      success: true,
      data: company.toJSON(),
    });
  })
);

// ============================================================================
// DELETE COMPANY
// ============================================================================

router.delete(
  '/:companyId',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      return databaseUnavailable(res);
    }

    const authReq = req as AuthenticatedRequest;
    const { companyId } = req.params;

    const company = await findAccessibleCompany(companyId, authReq.authUser!.id);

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

    if (company.ownerId !== authReq.authUser!.id) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Only the workspace owner can delete this bot',
          statusCode: 403,
        },
      });
    }

    const documents = await DocumentModel.find({ companyId }).select('_id');
    for (const document of documents) {
      await deleteDocumentWithChunks(document._id.toString());
    }

    const conversations = await ConversationModel.find({ companyId }).select('_id');
    const conversationIds = conversations.map((conversation) => conversation._id.toString());

    if (conversationIds.length > 0) {
      await ChatMessageModel.deleteMany({ conversationId: { $in: conversationIds } });
    }

    await ConversationModel.deleteMany({ companyId });
    await CompanyModel.findByIdAndDelete(companyId);

    try {
      const mlResponse = await fetch(`${ML_SERVICE_URL}/model/${companyId}`, {
        method: 'DELETE',
      });

      if (!mlResponse.ok) {
        logger.warn('Failed to delete ML model while deleting company', {
          companyId,
          status: mlResponse.status,
        });
      }
    } catch (error) {
      logger.warn('ML model cleanup skipped while deleting company', {
        companyId,
        error: error instanceof Error ? error.message : error,
      });
    }

    res.json({
      success: true,
      data: {
        companyId,
        deleted: true,
      },
    });
  })
);

// ============================================================================
// GET COMPANIES FOR USER
// ============================================================================

router.get(
  '/user/:userId',
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDatabaseConnected()) {
      if (isDevFallbackEnabled()) {
        return res.json({ success: true, data: [] });
      }
      return databaseUnavailable(res);
    }

    const { userId } = req.params;

    const companies = await CompanyModel.find({
      $or: [{ ownerId: userId }, { 'members.userId': userId }],
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: companies.map((c) => c.toJSON()),
    });
  })
);

export default router;
