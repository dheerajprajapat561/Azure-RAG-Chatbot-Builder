// ============================================================================
// CHAT ROUTES
// ============================================================================

import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { strictRateLimiter } from '../middleware/rateLimiter';
import { executeRAGQuery, executeStreamingRAGQuery } from '../services/ragPipeline';
import { ConversationModel, ChatMessageModel } from '../models/Conversation';
import { logger } from '../config/logger';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ============================================================================
// CREATE CONVERSATION
// ============================================================================

router.post(
  '/:companyId/conversations',
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { userId, title } = req.body;

    const conversation = await ConversationModel.create({
      companyId,
      userId,
      title: title || 'New Conversation',
      messages: [],
    });

    res.json({
      success: true,
      data: conversation.toJSON(),
    });
  })
);

// ============================================================================
// GET CONVERSATION
// ============================================================================

router.get(
  '/:companyId/conversations/:conversationId',
  asyncHandler(async (req: Request, res: Response) => {
    const { conversationId } = req.params;

    const conversation = await ConversationModel.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'CONVERSATION_NOT_FOUND',
          message: 'Conversation not found',
          statusCode: 404,
        },
      });
    }

    // Load messages
    const messages = await ChatMessageModel.find({
      conversationId,
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: {
        ...conversation.toJSON(),
        messages: messages.map((m) => m.toJSON()),
      },
    });
  })
);

// ============================================================================
// SEND MESSAGE (NON-STREAMING)
// ============================================================================

router.post(
  '/:companyId/messages',
  strictRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { conversationId, message, userId } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_MESSAGE',
          message: 'Message is required',
          statusCode: 400,
        },
      });
    }

    const startTime = Date.now();

    // Create user message
    const userMessage = await ChatMessageModel.create({
      conversationId,
      role: 'user',
      content: message,
    });

    // Execute RAG query
    const result = await executeRAGQuery({
      query: message,
      companyId,
      conversationId,
    });

    // Create assistant message
    const assistantMessage = await ChatMessageModel.create({
      conversationId,
      role: 'assistant',
      content: result.answer,
      sources: result.sources,
      tokensUsed: result.tokensUsed,
      latencyMs: result.totalLatencyMs,
      aiModel: result.model,
    });

    // Update conversation
    await ConversationModel.findByIdAndUpdate(conversationId, {
      $push: { messages: { $each: [userMessage._id, assistantMessage._id] } },
      $inc: {
        messageCount: 2,
        tokensUsed: result.tokensUsed,
      },
      lastMessageAt: new Date(),
    });

    res.json({
      success: true,
      data: {
        userMessage: userMessage.toJSON(),
        assistantMessage: assistantMessage.toJSON(),
        metadata: {
          searchResults: result.searchResultCount,
          confidence: result.confidence,
          retrieval: result.retrieval,
          searchLatencyMs: result.searchLatencyMs,
          generationLatencyMs: result.generationLatencyMs,
          totalLatencyMs: result.totalLatencyMs,
          tokensUsed: result.tokensUsed,
          model: result.model,
        },
      },
    });
  })
);

// ============================================================================
// SEND MESSAGE (STREAMING)
// ============================================================================

router.post(
  '/:companyId/messages/stream',
  strictRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.params;
    const { conversationId, message, userId } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_MESSAGE',
          message: 'Message is required',
          statusCode: 400,
        },
      });
    }

    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Create user message
    const userMessage = await ChatMessageModel.create({
      conversationId,
      role: 'user',
      content: message,
    });

    let fullAnswer = '';
    let sources: any[] = [];
    let tokensUsed = 0;
    let aiModel: string | undefined;
    let confidence: any;
    let retrieval: any;

    try {
      // Stream RAG response
      for await (const chunk of executeStreamingRAGQuery({
        query: message,
        companyId,
        conversationId,
        stream: true,
      })) {
        if (chunk.type === 'token') {
          fullAnswer += chunk.data;
          res.write(`data: ${JSON.stringify({ type: 'token', data: chunk.data })}\n\n`);
        } else if (chunk.type === 'metadata') {
          if (chunk.data.sources) {
            sources = chunk.data.sources;
          }
          if (chunk.data.model) {
            aiModel = chunk.data.model;
          }
          if (chunk.data.confidence) {
            confidence = chunk.data.confidence;
          }
          if (chunk.data.retrieval) {
            retrieval = chunk.data.retrieval;
          }
          res.write(`data: ${JSON.stringify({ type: 'metadata', data: chunk.data })}\n\n`);
        }
      }

      // Create assistant message
      const assistantMessage = await ChatMessageModel.create({
        conversationId,
        role: 'assistant',
        content: fullAnswer,
        sources,
        tokensUsed,
        aiModel,
      });

      // Update conversation
      await ConversationModel.findByIdAndUpdate(conversationId, {
        $push: { messages: { $each: [userMessage._id, assistantMessage._id] } },
        $inc: { messageCount: 2, tokensUsed },
        lastMessageAt: new Date(),
      });

      // Send completion event
      res.write(`data: ${JSON.stringify({ type: 'done', messageId: assistantMessage._id, confidence, retrieval, model: aiModel })}\n\n`);
      res.end();
    } catch (error) {
      logger.error('Error in streaming chat', { error });
      res.write(`data: ${JSON.stringify({ type: 'error', error: 'Failed to generate response' })}\n\n`);
      res.end();
    }
  })
);

// ============================================================================
// RATE MESSAGE (FEEDBACK)
// ============================================================================

router.post(
  '/messages/:messageId/feedback',
  asyncHandler(async (req: Request, res: Response) => {
    const { messageId } = req.params;
    const { liked, feedback } = req.body;

    await ChatMessageModel.findByIdAndUpdate(messageId, {
      liked,
      feedback,
    });

    res.json({
      success: true,
      data: { messageId, liked, feedback },
    });
  })
);

export default router;
