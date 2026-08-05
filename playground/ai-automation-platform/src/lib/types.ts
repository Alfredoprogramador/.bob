// ─── Shared Types ────────────────────────────────────────────────────────────

export type AIProvider = "openai" | "huggingface";

export type NodeType =
  | "trigger"
  | "llm"
  | "huggingface"
  | "transform"
  | "condition"
  | "output";

export interface NodeConfig {
  // LLM / HuggingFace shared
  provider?: AIProvider;
  model?: string;
  prompt?: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  // HuggingFace specific
  task?: "text-generation" | "summarization" | "text-classification" | "translation";
  // Transform
  expression?: string;
  // Condition
  conditionField?: string;
  conditionOperator?: "eq" | "neq" | "contains" | "gt" | "lt";
  conditionValue?: string;
  // Output
  outputKey?: string;
}

export interface PipelineNode {
  id: string;
  type: NodeType;
  label: string;
  config: NodeConfig;
  position: { x: number; y: number };
}

export interface PipelineEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export type PipelineStatus = "idle" | "active" | "paused" | "error";

export interface Pipeline {
  id: string;
  name: string;
  description?: string;
  nodes: PipelineNode[];
  edges: PipelineEdge[];
  status: PipelineStatus;
  schedule?: string; // cron expression
  createdAt: string;
  updatedAt: string;
}

export type RunStatus = "pending" | "running" | "success" | "failed";

export interface RunLog {
  nodeId: string;
  nodeLabel: string;
  status: "running" | "success" | "failed" | "skipped";
  input?: unknown;
  output?: unknown;
  error?: string;
  durationMs?: number;
  timestamp: string;
}

export interface PipelineRun {
  id: string;
  pipelineId: string;
  pipelineName: string;
  status: RunStatus;
  trigger: "manual" | "schedule";
  startedAt: string;
  finishedAt?: string;
  logs: RunLog[];
  result?: unknown;
  error?: string;
}
