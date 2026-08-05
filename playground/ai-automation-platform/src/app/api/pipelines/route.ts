import { NextResponse } from "next/server";
import { readPipelines, upsertPipeline } from "@/lib/store";
import { Pipeline } from "@/lib/types";
import { v4 as uuid } from "uuid";

export async function GET() {
  const pipelines = readPipelines();
  return NextResponse.json(pipelines);
}

export async function POST(req: Request) {
  const body = await req.json();
  const now = new Date().toISOString();
  const pipeline: Pipeline = {
    id: uuid(),
    name: body.name ?? "Untitled Pipeline",
    description: body.description ?? "",
    nodes: body.nodes ?? [],
    edges: body.edges ?? [],
    status: "idle",
    schedule: body.schedule,
    createdAt: now,
    updatedAt: now,
  };
  upsertPipeline(pipeline);
  return NextResponse.json(pipeline, { status: 201 });
}
