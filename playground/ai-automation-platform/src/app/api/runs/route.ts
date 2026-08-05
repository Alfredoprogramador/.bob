import { NextResponse } from "next/server";
import { readRuns } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pipelineId = searchParams.get("pipelineId");
  let runs = readRuns().reverse(); // newest first
  if (pipelineId) runs = runs.filter((r) => r.pipelineId === pipelineId);
  return NextResponse.json(runs.slice(0, 100));
}
