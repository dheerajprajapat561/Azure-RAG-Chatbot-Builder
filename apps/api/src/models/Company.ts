// ============================================================================
// MONGOOSE MODELS
// ============================================================================

import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';
import {
  UserRole,
  ChatbotTone,
  ResponseLength,
  SubscriptionPlan,
} from '../types/shared';

// ============================================================================
// COMPANY MODEL
// ============================================================================

export interface ICompany extends MongooseDocument {
  name: string;
  slug: string;
  ownerId: string;
  members: any[];
  customInstructions?: string;
  tone?: string;
  temperature?: number;
  maxTokens?: number;
  responseLength?: string;
  brandColor?: string;
  logo?: string;
  brandName?: string;
  plan: string;
  documentCount: number;
  queryCount: number;
  storageUsedMB: number;
}

const CompanyMemberSchema = new Schema({
  userId: { type: String, required: true },
  role: { type: String, enum: Object.values(UserRole), required: true },
  addedAt: { type: Date, default: Date.now },
});

const CompanySchema = new Schema<ICompany>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    ownerId: { type: String, required: true, index: true },
    members: [CompanyMemberSchema],

    // Chatbot Configuration
    customInstructions: String,
    tone: { type: String, enum: Object.values(ChatbotTone) },
    temperature: { type: Number, min: 0, max: 1, default: 0.1 },
    maxTokens: { type: Number, min: 100, max: 4000, default: 2000 },
    responseLength: { type: String, enum: Object.values(ResponseLength) },

    // Branding
    brandColor: String,
    logo: String,
    brandName: String,

    // Limits & Usage
    plan: {
      type: String,
      enum: Object.values(SubscriptionPlan),
      default: SubscriptionPlan.FREE,
    },
    documentCount: { type: Number, default: 0 },
    queryCount: { type: Number, default: 0 },
    storageUsedMB: { type: Number, default: 0 },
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

export const CompanyModel = mongoose.model<ICompany>('Company', CompanySchema);
