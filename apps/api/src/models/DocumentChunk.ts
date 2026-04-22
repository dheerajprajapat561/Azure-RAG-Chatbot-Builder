import mongoose, { Document as MongooseDocument, Schema } from 'mongoose';

export interface IDocumentChunk extends MongooseDocument {
  externalId: string;
  documentId: string;
  companyId: string;
  content: string;
  embedding?: number[];
  chunkIndex: number;
  fileName?: string;
  pageNumber?: number;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentChunkSchema = new Schema<IDocumentChunk>(
  {
    externalId: { type: String, required: true, unique: true, index: true },
    documentId: { type: String, required: true, index: true },
    companyId: { type: String, required: true, index: true },
    content: { type: String, required: true },
    embedding: [Number],
    chunkIndex: { type: Number, required: true },
    fileName: String,
    pageNumber: Number,
    metadata: Schema.Types.Mixed,
  },
  {
    timestamps: true,
  }
);

DocumentChunkSchema.index({ companyId: 1, documentId: 1, chunkIndex: 1 });

export const DocumentChunkModel = mongoose.model<IDocumentChunk>('DocumentChunk', DocumentChunkSchema);