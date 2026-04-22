// ============================================================================
// AZURE BLOB STORAGE SERVICE
// ============================================================================

import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import { logger } from '../config/logger';
import { v4 as uuidv4 } from 'uuid';

const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'documents';

let blobServiceClient: BlobServiceClient | null = null;
let containerClient: ContainerClient | null = null;

// ============================================================================
// LAZY INITIALIZATION
// ============================================================================

async function getContainerClient(): Promise<ContainerClient> {
  if (containerClient) return containerClient;

  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;

  if (!connectionString || connectionString.includes('YOUR_')) {
    throw new Error(
      'Azure Blob Storage credentials not configured. Please set AZURE_STORAGE_CONNECTION_STRING in your .env file.'
    );
  }

  try {
    blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    containerClient = blobServiceClient.getContainerClient(containerName);

    // Create container if it doesn't exist
    await containerClient.createIfNotExists();

    logger.info('✅ Azure Blob Storage initialized', { containerName });
    return containerClient;
  } catch (error) {
    logger.error('Failed to initialize Blob Storage', { error });
    throw new Error('Failed to initialize Azure Blob Storage');
  }
}

// ============================================================================
// UPLOAD OPERATIONS
// ============================================================================

export interface UploadOptions {
  companyId: string;
  fileName: string;
  buffer: Buffer;
  contentType?: string;
}

export async function uploadDocument(
  options: UploadOptions
): Promise<{ blobUrl: string; blobName: string }> {
  try {
    const client = await getContainerClient();
    const blobName = `${options.companyId}/${uuidv4()}-${options.fileName}`;
    const blockBlobClient = client.getBlockBlobClient(blobName);

    await blockBlobClient.upload(options.buffer, options.buffer.length, {
      blobHTTPHeaders: {
        blobContentType: options.contentType || 'application/octet-stream',
      },
      metadata: {
        companyId: options.companyId,
        originalFileName: options.fileName,
        uploadedAt: new Date().toISOString(),
      },
    });

    const blobUrl = blockBlobClient.url;

    logger.info('Document uploaded to Blob Storage', {
      blobName,
      companyId: options.companyId,
      sizeBytes: options.buffer.length,
    });

    return { blobUrl, blobName };
  } catch (error) {
    logger.error('Error uploading document', { error });
    throw new Error('Failed to upload document to storage');
  }
}

// ============================================================================
// DOWNLOAD OPERATIONS
// ============================================================================

export async function downloadDocument(blobName: string): Promise<Buffer> {
  try {
    const client = await getContainerClient();
    const blockBlobClient = client.getBlockBlobClient(blobName);
    const downloadResponse = await blockBlobClient.download();

    const chunks: Buffer[] = [];
    for await (const chunk of downloadResponse.readableStreamBody!) {
      chunks.push(Buffer.from(chunk));
    }

    const buffer = Buffer.concat(chunks);

    logger.info('Document downloaded from Blob Storage', { blobName });

    return buffer;
  } catch (error) {
    logger.error('Error downloading document', { error, blobName });
    throw new Error('Failed to download document from storage');
  }
}

// ============================================================================
// DELETE OPERATIONS
// ============================================================================

export async function deleteDocument(blobName: string): Promise<void> {
  try {
    const client = await getContainerClient();
    const blockBlobClient = client.getBlockBlobClient(blobName);
    await blockBlobClient.deleteIfExists();

    logger.info('Document deleted from Blob Storage', { blobName });
  } catch (error) {
    logger.error('Error deleting document', { error, blobName });
    throw new Error('Failed to delete document from storage');
  }
}

// ============================================================================
// GET SIGNED URL (For temporary access)
// ============================================================================

export async function getSignedUrl(
  blobName: string,
  expiryHours: number = 1
): Promise<string> {
  try {
    const client = await getContainerClient();
    const blockBlobClient = client.getBlockBlobClient(blobName);
    
    // Generate SAS token
    const expiresOn = new Date();
    expiresOn.setHours(expiresOn.getHours() + expiryHours);

    // For production, implement proper SAS token generation
    // This is a placeholder implementation
    const url = blockBlobClient.url;

    logger.info('Generated signed URL', { blobName, expiryHours });

    return url;
  } catch (error) {
    logger.error('Error generating signed URL', { error, blobName });
    throw new Error('Failed to generate signed URL');
  }
}

// ============================================================================
// LIST DOCUMENTS
// ============================================================================

export async function listDocuments(companyId: string): Promise<string[]> {
  try {
    const client = await getContainerClient();
    const prefix = `${companyId}/`;
    const blobNames: string[] = [];

    for await (const blob of client.listBlobsFlat({ prefix })) {
      blobNames.push(blob.name);
    }

    logger.info('Listed documents from Blob Storage', {
      companyId,
      count: blobNames.length,
    });

    return blobNames;
  } catch (error) {
    logger.error('Error listing documents', { error, companyId });
    throw new Error('Failed to list documents from storage');
  }
}
