// ============================================================================
// SCHEDULER — Cron-style automated tasks
// - Nightly FAISS index rebuild for all active companies
// - Auto-retry failed documents every 15 minutes
// - Periodic health checks on the ML service
// ============================================================================

import { DocumentModel } from '../models/Document';
import { CompanyModel } from '../models/Company';
import { enqueueJob, getQueueStats } from './jobQueue';
import { logger } from '../config/logger';
import { io } from '../index';
import { isDatabaseConnected } from '../config/database';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8100';

interface ScheduledTask {
  name: string;
  intervalMs: number;
  handler: () => Promise<void>;
  lastRun: number;
  enabled: boolean;
}

const tasks: ScheduledTask[] = [];
let schedulerRunning = false;
let schedulerTimer: NodeJS.Timeout | null = null;

// ============================================================================
// TASK: Auto-retry failed documents
// ============================================================================

async function autoRetryFailedDocuments(): Promise<void> {
  if (!isDatabaseConnected()) {
    logger.debug('Auto-retry skipped: MongoDB unavailable');
    return;
  }

  const failedDocs = await DocumentModel.find({
    status: 'error',
    // Only retry docs that failed less than 3 hours ago
    updatedAt: { $gte: new Date(Date.now() - 3 * 60 * 60 * 1000) },
  }).limit(10);

  if (failedDocs.length === 0) return;

  logger.info('Auto-retry: found failed documents', { count: failedDocs.length });

  for (const doc of failedDocs) {
    await enqueueJob('document:retry', {
      documentId: doc._id.toString(),
      companyId: doc.companyId,
    }, { maxAttempts: 2 });

    logger.info('Auto-retry: enqueued document', { documentId: doc._id.toString() });
  }
}

// ============================================================================
// TASK: Nightly full retrain for active companies
// ============================================================================

async function nightlyRetrain(): Promise<void> {
  if (!isDatabaseConnected()) {
    logger.debug('Nightly retrain skipped: MongoDB unavailable');
    return;
  }

  // Find companies that have had new documents processed in the last 24h
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const activeCompanyIds = await DocumentModel.distinct('companyId', {
    status: 'ready',
    processedAt: { $gte: oneDayAgo },
  });

  if (activeCompanyIds.length === 0) {
    logger.info('Nightly retrain: no active companies found');
    return;
  }

  logger.info('Nightly retrain: scheduling retrains', { companies: activeCompanyIds.length });

  for (const companyId of activeCompanyIds) {
    await enqueueJob('ml:retrain', { companyId }, { maxAttempts: 2 });
  }
}

// ============================================================================
// TASK: ML service health check
// ============================================================================

let consecutiveFailures = 0;

async function mlHealthCheck(): Promise<void> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${ML_SERVICE_URL}/health`, { signal: controller.signal });
    clearTimeout(timeout);

    if (response.ok) {
      if (consecutiveFailures > 0) {
        logger.info('ML service recovered after %d failures', consecutiveFailures);
        emitGlobal('ml:health', { status: 'ok', recovered: true });
      }
      consecutiveFailures = 0;
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    consecutiveFailures++;
    const msg = error instanceof Error ? error.message : String(error);
    logger.warn('ML health check failed', { consecutive: consecutiveFailures, error: msg });
    emitGlobal('ml:health', { status: 'unhealthy', consecutive: consecutiveFailures, error: msg });
  }
}

// ============================================================================
// TASK: Queue stats broadcast
// ============================================================================

async function broadcastQueueStats(): Promise<void> {
  const stats = await getQueueStats();
  emitGlobal('queue:stats', stats);
}

// ============================================================================
// SCHEDULER ENGINE
// ============================================================================

export function registerDefaultTasks(): void {
  // Auto-retry every 15 minutes
  tasks.push({
    name: 'auto-retry-failed',
    intervalMs: 15 * 60 * 1000,
    handler: autoRetryFailedDocuments,
    lastRun: 0,
    enabled: true,
  });

  // Nightly retrain every 24 hours (first run after 1 hour)
  tasks.push({
    name: 'nightly-retrain',
    intervalMs: 24 * 60 * 60 * 1000,
    handler: nightlyRetrain,
    lastRun: Date.now() - 23 * 60 * 60 * 1000, // First run in ~1h
    enabled: true,
  });

  // ML health check every 60 seconds
  tasks.push({
    name: 'ml-health-check',
    intervalMs: 60 * 1000,
    handler: mlHealthCheck,
    lastRun: 0,
    enabled: true,
  });

  // Queue stats every 10 seconds
  tasks.push({
    name: 'queue-stats-broadcast',
    intervalMs: 10 * 1000,
    handler: broadcastQueueStats,
    lastRun: 0,
    enabled: true,
  });
}

export function startScheduler(): void {
  if (schedulerRunning) return;
  schedulerRunning = true;

  registerDefaultTasks();

  schedulerTimer = setInterval(async () => {
    const now = Date.now();

    for (const task of tasks) {
      if (!task.enabled) continue;
      if (now - task.lastRun < task.intervalMs) continue;

      task.lastRun = now;

      try {
        await task.handler();
      } catch (error) {
        logger.error('Scheduler task failed', {
          task: task.name,
          error: error instanceof Error ? error.message : error,
        });
      }
    }
  }, 5000); // Check every 5 seconds

  logger.info('Scheduler started with %d tasks', tasks.length);
}

export function stopScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
  schedulerRunning = false;
  tasks.length = 0;
  logger.info('Scheduler stopped');
}

export function getSchedulerStatus(): { running: boolean; tasks: { name: string; enabled: boolean; lastRun: number; intervalMs: number }[] } {
  return {
    running: schedulerRunning,
    tasks: tasks.map((t) => ({
      name: t.name,
      enabled: t.enabled,
      lastRun: t.lastRun,
      intervalMs: t.intervalMs,
    })),
  };
}

// ============================================================================
// Helper
// ============================================================================

function emitGlobal(event: string, data: any): void {
  try {
    if (io) {
      io.emit(event, data);
    }
  } catch {
    // Socket.IO not ready
  }
}
