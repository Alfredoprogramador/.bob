// ─── BullMQ Queue Setup ───────────────────────────────────────────────────────
import { Queue } from "bullmq";
import IORedis from "ioredis";

let connection: IORedis | null = null;
let pipelineQueue: Queue | null = null;

export function getRedisConnection(): IORedis {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
      maxRetriesPerRequest: null,
    });
  }
  return connection;
}

export function getPipelineQueue(): Queue {
  if (!pipelineQueue) {
    pipelineQueue = new Queue("pipeline-runs", {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 50 },
      },
    });
  }
  return pipelineQueue;
}

export interface PipelineJobData {
  pipelineId: string;
  input?: unknown;
  trigger: "manual" | "schedule";
}

export async function enqueuePipelineRun(data: PipelineJobData): Promise<string> {
  const queue = getPipelineQueue();
  const job = await queue.add("run", data);
  return job.id ?? "";
}
