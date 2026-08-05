// ─── In-memory store (JSON file-backed for persistence without a DB) ──────────
import fs from "fs";
import path from "path";
import { Pipeline, PipelineRun } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const PIPELINES_FILE = path.join(DATA_DIR, "pipelines.json");
const RUNS_FILE = path.join(DATA_DIR, "runs.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ─── Pipelines ────────────────────────────────────────────────────────────────

export function readPipelines(): Pipeline[] {
  ensureDir();
  if (!fs.existsSync(PIPELINES_FILE)) return [];
  return JSON.parse(fs.readFileSync(PIPELINES_FILE, "utf-8")) as Pipeline[];
}

export function writePipelines(pipelines: Pipeline[]): void {
  ensureDir();
  fs.writeFileSync(PIPELINES_FILE, JSON.stringify(pipelines, null, 2));
}

export function getPipeline(id: string): Pipeline | undefined {
  return readPipelines().find((p) => p.id === id);
}

export function upsertPipeline(pipeline: Pipeline): Pipeline {
  const all = readPipelines();
  const idx = all.findIndex((p) => p.id === pipeline.id);
  if (idx >= 0) all[idx] = pipeline;
  else all.push(pipeline);
  writePipelines(all);
  return pipeline;
}

export function deletePipeline(id: string): void {
  writePipelines(readPipelines().filter((p) => p.id !== id));
}

// ─── Runs ─────────────────────────────────────────────────────────────────────

export function readRuns(): PipelineRun[] {
  ensureDir();
  if (!fs.existsSync(RUNS_FILE)) return [];
  return JSON.parse(fs.readFileSync(RUNS_FILE, "utf-8")) as PipelineRun[];
}

export function writeRuns(runs: PipelineRun[]): void {
  ensureDir();
  fs.writeFileSync(RUNS_FILE, JSON.stringify(runs, null, 2));
}

export function getRun(id: string): PipelineRun | undefined {
  return readRuns().find((r) => r.id === id);
}

export function upsertRun(run: PipelineRun): PipelineRun {
  const all = readRuns();
  const idx = all.findIndex((r) => r.id === run.id);
  if (idx >= 0) all[idx] = run;
  else all.push(run);
  // Keep only last 200 runs
  const trimmed = all.slice(-200);
  writeRuns(trimmed);
  return run;
}
