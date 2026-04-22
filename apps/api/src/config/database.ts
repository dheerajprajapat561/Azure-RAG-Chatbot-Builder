// ============================================================================
// MONGODB DATABASE CONNECTION
// ============================================================================

import mongoose from 'mongoose';
import { logger } from '../utils/logger';

mongoose.set('bufferCommands', false);

// Fix MongoDB URIs where the password contains unencoded special characters (e.g. @)
function fixMongoUri(uri: string): string {
  const protocolEnd = uri.indexOf('://');
  if (protocolEnd === -1) return uri;
  const rest = uri.substring(protocolEnd + 3);
  const lastAt = rest.lastIndexOf('@');
  if (lastAt === -1) return uri;
  const credsPart = rest.substring(0, lastAt);
  const hostPart = rest.substring(lastAt + 1);
  const colonIdx = credsPart.indexOf(':');
  if (colonIdx === -1) return uri;

  // Normalize already-encoded credentials to avoid double encoding.
  const normalizeCredential = (value: string): string => {
    try {
      return encodeURIComponent(decodeURIComponent(value));
    } catch {
      return encodeURIComponent(value);
    }
  };

  const user = normalizeCredential(credsPart.substring(0, colonIdx));
  const password = normalizeCredential(credsPart.substring(colonIdx + 1));
  return uri.substring(0, protocolEnd + 3) + user + ':' + password + '@' + hostPart;
}

export async function connectDB(): Promise<boolean> {
  try {
    const rawUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/rag-chatbot';

    // Skip connection only if URI is an obvious placeholder.
    if (
      rawUri.includes('YOUR_PASSWORD_HERE') ||
      rawUri.includes('YOUR_') ||
      rawUri.includes('username:password@')
    ) {
      logger.warn('⚠️  MongoDB credentials not configured - skipping connection');
      logger.info('💡 Set MONGODB_URI (or MONGO_URI) in .env to enable database features');
      return false;
    }

    const mongoUri = fixMongoUri(rawUri);

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });

    logger.info('✅ MongoDB connected successfully', {
      host: mongoose.connection.host,
      name: mongoose.connection.name,
    });

    // Connection event handlers
    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error', { error });
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

    return true;
  } catch (error) {
    logger.warn('⚠️  Failed to connect to MongoDB (continuing without database)', { error });
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected gracefully');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB', { error });
    throw error;
  }
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
