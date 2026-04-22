import Groq from "groq-sdk";
import { logger } from "../utils/logger";

class GroqService {
  private client: Groq | null = null;
  private model: string = "llama-3.1-70b-versatile";
  private initialized = false;

  private ensureInit() {
    if (this.initialized) return;
    this.initialized = true;

    const apiKey = process.env.GROQ_API_KEY;
    this.model = process.env.GROQ_MODEL || "llama-3.1-70b-versatile";

    if (!apiKey || apiKey.includes("YOUR_GROQ_API_KEY")) {
      logger.warn("⚠️  Groq API key not configured");
      return;
    }

    this.client = new Groq({ apiKey });
    logger.info(`✅ Groq initialized with model: ${this.model}`);
  }

  async chat(messages: Array<{ role: string; content: string }>, options?: {
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
  }) {
    this.ensureInit();
    if (!this.client) {
      throw new Error("Groq client not initialized. Add GROQ_API_KEY to .env");
    }

    try {
      const completion = await this.client.chat.completions.create({
        messages: messages as any,
        model: this.model,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 2048,
        stream: false,
      });

      return completion;
    } catch (error: any) {
      logger.error("Groq API error:", error.message);
      throw error;
    }
  }

  async streamChat(messages: Array<{ role: string; content: string }>, options?: {
    temperature?: number;
    maxTokens?: number;
  }) {
    this.ensureInit();
    if (!this.client) {
      throw new Error("Groq client not initialized. Add GROQ_API_KEY to .env");
    }

    const stream = await this.client.chat.completions.create({
      messages: messages as any,
      model: this.model,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2048,
      stream: true,
    });

    return stream;
  }

  isAvailable(): boolean {
    this.ensureInit();
    return this.client !== null;
  }

  getModel(): string {
    return this.model;
  }
}

export const groqService = new GroqService();
