import { NextResponse } from "next/server";
import { getPipeline, upsertPipeline, deletePipeline } from "@/lib/store";

interface Ctx { params: { id: string } }

export async function GET(_: Request, { params }: Ctx) {
  const pipeline = getPipeline(params.id);
  if (!pipeline) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(pipeline);
}

export async function PUT(req: Request, { params }: Ctx) {
  const existing = getPipeline(params.id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const updated = { ...existing, ...body, id: params.id, updatedAt: new Date().toISOString() };
  upsertPipeline(updated);
  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: Ctx) {
  deletePipeline(params.id);
  return NextResponse.json({ ok: true });
}
