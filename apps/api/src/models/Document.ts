// ============================================================================
// DOCUMENT MODEL
// ============================================================================

import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';
import { DocumentStatus } from '../types/shared';

export interface IDocument extends MongooseDocument {
  companyId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: string;
  processingError?: string;
  chunkCount: number;
  azureBlobUrl: string;
  azureBlobContainer: string;
  uploadedBy: string;
  uploadedAt: Date;
  processedAt?: Date;
  lastIndexedAt?: Date;
  tags?: string[];
  category?: string;
}

const DocumentSchema = new Schema<IDocument>(
  {
    companyId: { type: String, required: true, index: true },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },

    // Processing
    status: {
      type: String,
      enum: Object.values(DocumentStatus),
      default: DocumentStatus.UPLOADING,
      index: true,
    },
    processingError: String,
    chunkCount: { type: Number, default: 0 },

    // Storage
    azureBlobUrl: { type: String, required: true },
    azureBlobContainer: { type: String, required: true },

    // Metadata
    uploadedBy: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
    processedAt: Date,
    lastIndexedAt: Date,

    // Tags & Categories
    tags: [String],
    category: String,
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

DocumentSchema.index({ companyId: 1, status: 1 });
DocumentSchema.index({ uploadedBy: 1 });
DocumentSchema.index({ createdAt: -1 });

export const DocumentModel = mongoose.model<IDocument>('Document', DocumentSchema);
