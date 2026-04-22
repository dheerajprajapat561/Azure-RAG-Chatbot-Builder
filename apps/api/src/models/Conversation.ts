// ============================================================================
// CONVERSATION & MESSAGE MODELS
// ============================================================================

import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';
import { MessageRole } from '../types/shared';

export interface IConversation extends MongooseDocument {
  companyId: string;
  userId?: string;
  title?: string;
  messages: string[];
  messageCount: number;
  tokensUsed: number;
  avgResponseTime?: number;
  rating?: number;
  feedbackComment?: string;
  lastMessageAt?: Date;
}

export interface IChatMessage extends MongooseDocument {
  conversationId: string;
  role: string;
  content: string;
  sources?: any[];
  searchResults?: any[];
  tokensUsed?: number;
  latencyMs?: number;
  aiModel?: string;
  liked?: boolean;
  feedback?: string;
}

// ============================================================================
// SOURCE CITATION SCHEMA
// ============================================================================

const SourceCitationSchema = new Schema({
  documentId: { type: String, required: true },
  documentName: String,
  chunkId: String,
  content: String,
  pageNumber: Number,
  relevanceScore: Number,
  azureBlobUrl: String,
}, { _id: false });

// ============================================================================
// CHAT MESSAGE SCHEMA
// ============================================================================

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    conversationId: { type: String, required: true, index: true },
    role: { type: String, enum: Object.values(MessageRole), required: true },
    content: { type: String, required: true },

    // RAG Context
    sources: [SourceCitationSchema],
    searchResults: [Schema.Types.Mixed],

    // Performance
    tokensUsed: Number,
    latencyMs: Number,
    aiModel: String,

    // User Interaction
    liked: Boolean,
    feedback: String,
  },
  {
    timestamps: true,
    toJSON: {
      transform(_, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

ChatMessageSchema.index({ conversationId: 1, createdAt: 1 });

export const ChatMessageModel = mongoose.model<IChatMessage>(
  'ChatMessage',
  ChatMessageSchema
);

// ============================================================================
// CONVERSATION SCHEMA
// ============================================================================

const ConversationSchema = new Schema<IConversation>(
  {
    companyId: { type: String, required: true, index: true },
    userId: { type: String, index: true },
    title: String,

    messages: { type: [String], default: [] }, // Array of message IDs

    // Analytics
    messageCount: { type: Number, default: 0 },
    tokensUsed: { type: Number, default: 0 },
    avgResponseTime: Number,

    // Feedback
    rating: { type: Number, min: 1, max: 5 },
    feedbackComment: String,

    lastMessageAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

ConversationSchema.index({ companyId: 1, createdAt: -1 });
ConversationSchema.index({ userId: 1, createdAt: -1 });

export const ConversationModel = mongoose.model<IConversation>(
  'Conversation',
  ConversationSchema
);
