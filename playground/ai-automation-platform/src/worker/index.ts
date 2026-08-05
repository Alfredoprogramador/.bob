// ─── BullMQ Worker Process ────────────────────────────────────────────────────
// Run with: npm run worker
import { Worker } from "bullmq";
import { getRedisConnection, PipelineJobData } from "../lib/queue";
import { getPipeline } from "../lib/store";
import { executePipeline } from "../lib/engine";

const worker = new Worker<PipelineJobData>(
  "pipeline-runs",
  async (job) => {
    const { pipelineId, input, trigger } = job.data;
    console.log(`[worker] Running pipeline ${pipelineId} (job ${job.id})`);

    const pipeline = getPipeline(pipelineId);
    if (!pipeline) throw new Error(`Pipeline ${pipelineId} not found`);

    const run = await executePipeline(pipeline, input, trigger);
    console.log(`[worker] Pipeline ${pipelineId} finished with status: ${run.status}`);
    return run;
  },
  {
    connection: getRedisConnection(),
    concurrency: 5,
  }
);

worker.on("completed", (job) => {
  console.log(`[worker] Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`[worker] Job ${job?.id} failed:`, err.message);
});

console.log("[worker] Pipeline worker started. Waiting for jobs...");
