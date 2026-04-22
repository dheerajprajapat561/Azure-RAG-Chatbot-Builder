// ============================================================================
// JOB QUEUE — Redis-backed reliable queue for document processing & ML training
// Uses sorted sets for delayed retries and lists for FIFO processing.
// ============================================================================

import { getRedisClient } from '../config/redis';
import { logger } from '../config/logger';

export type JobType = 'document:process' | 'ml:train' | 'ml:retrain' | 'document:retry';

export interface Job<T = any> {
  id: string;
  type: JobType;
  payload: T;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  scheduledAt?: string;
  error?: string;
}

const QUEUE_KEY = 'jobqueue:pending';
const PROCESSING_KEY = 'jobqueue:processing';
const FAILED_KEY = 'jobqueue:failed';
const DELAYED_KEY = 'jobqueue:delayed';
const COMPLETED_KEY = 'jobqueue:completed';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function enqueueJob<T>(type: JobType, payload: T, options?: { maxAttempts?: number; delayMs?: number }): Promise<string> {
  const redis = getRedisClient();
  if (!redis) {
    logger.warn('Redis not available — executing job inline');
    return 'inline-' + generateId();
  }

  const job: Job<T> = {
    id: generateId(),
    type,
    payload,
    attempts: 0,
    maxAttempts: options?.maxAttempts ?? 3,
    createdAt: new Date().toISOString(),
  };

  const serialized = JSON.stringify(job);

  if (options?.delayMs && options.delayMs > 0) {
    const executeAt = Date.now() + options.delayMs;
    await redis.zAdd(DELAYED_KEY, { score: executeAt, value: serialized });
    logger.info('Job enqueued (delayed)', { id: job.id, type, delayMs: options.delayMs });
  } else {
    await redis.rPush(QUEUE_KEY, serialized);
    logger.info('Job enqueued', { id: job.id, type });
  }

  return job.id;
}

export async function dequeueJob(): Promise<Job | null> {
  const redis = getRedisClient();
  if (!redis) return null;

  // First, promote any delayed jobs whose time has come
  const now = Date.now();
  const readyJobs = await redis.zRangeByScore(DELAYED_KEY, 0, now);
  for (const jobStr of readyJobs) {
    await redis.zRem(DELAYED_KEY, jobStr);
    await redis.rPush(QUEUE_KEY, jobStr);
  }

  // Pop from the queue
  const jobStr = await redis.lPop(QUEUE_KEY);
  if (!jobStr) return null;

  const job: Job = JSON.parse(jobStr);
  job.attempts += 1;

  // Move to processing set
  await redis.hSet(PROCESSING_KEY, job.id, JSON.stringify(job));

  return job;
}

export async function completeJob(jobId: string): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;

  const jobStr = await redis.hGet(PROCESSING_KEY, jobId);
  await redis.hDel(PROCESSING_KEY, jobId);

  if (jobStr) {
    await redis.lPush(COMPLETED_KEY, jobStr);
    // Keep only last 500 completed
    await redis.lTrim(COMPLETED_KEY, 0, 499);
  }

  logger.info('Job completed', { jobId });
}

export async function failJob(jobId: string, error: string): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;

  const jobStr = await redis.hGet(PROCESSING_KEY, jobId);
  await redis.hDel(PROCESSING_KEY, jobId);

  if (!jobStr) return;

  const job: Job = JSON.parse(jobStr);
  job.error = error;

  if (job.attempts < job.maxAttempts) {
    // Exponential backoff: 5s, 20s, 80s, ...
    const delayMs = 5000 * Math.pow(4, job.attempts - 1);
    const executeAt = Date.now() + delayMs;
    await redis.zAdd(DELAYED_KEY, { score: executeAt, value: JSON.stringify(job) });
    logger.info('Job requeued for retry', { jobId, attempt: job.attempts, maxAttempts: job.maxAttempts, delayMs });
  } else {
    await redis.lPush(FAILED_KEY, JSON.stringify(job));
    await redis.lTrim(FAILED_KEY, 0, 199);
    logger.error('Job permanently failed', { jobId, attempts: job.attempts, error });
  }
}

export async function getQueueStats(): Promise<{
  pending: number;
  processing: number;
  delayed: number;
  failed: number;
  completed: number;
  recentFailed: Job[];
}> {
  const redis = getRedisClient();
  if (!redis) {
    return { pending: 0, processing: 0, delayed: 0, failed: 0, completed: 0, recentFailed: [] };
  }

  const [pending, processing, delayed, failed, completed, recentFailedRaw] = await Promise.all([
    redis.lLen(QUEUE_KEY),
    redis.hLen(PROCESSING_KEY),
    redis.zCard(DELAYED_KEY),
    redis.lLen(FAILED_KEY),
    redis.lLen(COMPLETED_KEY),
    redis.lRange(FAILED_KEY, 0, 9),
  ]);

  const recentFailed = recentFailedRaw.map((s) => JSON.parse(s) as Job);

  return { pending, processing, delayed, failed, completed, recentFailed };
}

export async function retryAllFailed(): Promise<number> {
  const redis = getRedisClient();
  if (!redis) return 0;

  let count = 0;
  let jobStr: string | null;

  while ((jobStr = await redis.lPop(FAILED_KEY)) !== null) {
    const job: Job = JSON.parse(jobStr);
    job.attempts = 0;
    job.error = undefined;
    await redis.rPush(QUEUE_KEY, JSON.stringify(job));
    count++;
  }

  logger.info('Retried all failed jobs', { count });
  return count;
}
