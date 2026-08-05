import { NextResponse } from "next/server";
import { getRun } from "@/lib/store";

interface Ctx { params: { id: string } }

export async function GET(_: Request, { params }: Ctx) {
  const run = getRun(params.id);
  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(run);
}
