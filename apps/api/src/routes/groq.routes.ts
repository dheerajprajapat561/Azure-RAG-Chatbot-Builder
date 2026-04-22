import { Router, Request, Response } from 'express';
import { groqService } from '../services/groq.service';
import { logger } from '../utils/logger';

const router = Router();

// Test Groq connection
router.get('/test', async (req: Request, res: Response) => {
  try {
    if (!groqService.isAvailable()) {
      return res.status(503).json({
        success: false,
        message: "Groq not configured. Add GROQ_API_KEY to your .env file",
        guide: "Get your free key at https://console.groq.com"
      });
    }

    const response = await groqService.chat([
      {
        role: "system",
        content: "You are a helpful assistant. Respond in one short sentence."
      },
      {
        role: "user",
        content: "Say hello and confirm you're working!"
      }
    ], { maxTokens: 100 });

    return res.json({
      success: true,
      model: groqService.getModel(),
      message: response.choices[0]?.message?.content,
      usage: response.usage
    });
  } catch (error: any) {
    logger.error('Groq test error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Simple chat endpoint
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: "Message is required"
      });
    }

    if (!groqService.isAvailable()) {
      return res.status(503).json({
        success: false,
        error: "Groq not configured. Add GROQ_API_KEY to .env"
      });
    }

    const messages = [
      {
        role: "system",
        content: "You are a helpful AI assistant for a document RAG chatbot."
      },
      ...history,
      {
        role: "user",
        content: message
      }
    ];

    const response = await groqService.chat(messages);

    return res.json({
      success: true,
      response: response.choices[0]?.message?.content,
      model: groqService.getModel(),
      usage: response.usage
    });
  } catch (error: any) {
    logger.error('Chat error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Streaming chat endpoint
router.post('/chat/stream', async (req: Request, res: Response) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!groqService.isAvailable()) {
      return res.status(503).json({ error: "Groq not configured" });
    }

    const messages = [
      {
        role: "system",
        content: "You are a helpful AI assistant."
      },
      ...history,
      {
        role: "user",
        content: message
      }
    ];

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const stream = await groqService.streamChat(messages);

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error: any) {
    logger.error('Stream error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
