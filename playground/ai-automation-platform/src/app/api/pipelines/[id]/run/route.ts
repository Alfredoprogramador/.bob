import { NextResponse } from "next/server";
import { getPipeline } from "@/lib/store";
import { executePipeline } from "@/lib/engine";
import { enqueuePipelineRun } from "@/lib/queue";

interface Ctx { params: { id: string } }

export async function POST(req: Request, { params }: Ctx) {
  const pipeline = getPipeline(params.id);
  if (!pipeline) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const useQueue = body.queue === true;

  if (useQueue) {
    // Enqueue via BullMQ (requires Redis + worker running)
    const jobId = await enqueuePipelineRun({
      pipelineId: pipeline.id,
      input: body.input,
      trigger: "manual",
    });
    return NextResponse.json({ queued: true, jobId });
  }

  // Direct synchronous execution (for demo / no-Redis mode)
  const run = await executePipeline(pipeline, body.input, "manual");
  return NextResponse.json(run);
}
