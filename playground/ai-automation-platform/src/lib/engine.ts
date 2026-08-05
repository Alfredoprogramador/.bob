// ─── Pipeline Execution Engine ────────────────────────────────────────────────
import { v4 as uuid } from "uuid";
import { Pipeline, PipelineNode, PipelineRun, RunLog } from "@/lib/types";
import { runAI } from "@/lib/ai/providers";
import { upsertRun } from "@/lib/store";

// ─── Expression evaluator for Transform nodes ─────────────────────────────────
function evalExpression(expression: string, context: Record<string, unknown>): unknown {
  try {
    // Simple template substitution: {{nodeId.output}} or {{input}}
    const interpolated = expression.replace(
      /\{\{([^}]+)\}\}/g,
      (_, key: string) => {
        const val = key.split(".").reduce((obj: unknown, k) => {
          if (obj && typeof obj === "object") return (obj as Record<string, unknown>)[k];
          return undefined;
        }, context as unknown);
        return val != null ? String(val) : "";
      }
    );
    return interpolated;
  } catch {
    return expression;
  }
}

// ─── Execute a single node ────────────────────────────────────────────────────
async function executeNode(
  node: PipelineNode,
  context: Record<string, unknown>
): Promise<unknown> {
  const cfg = node.config;

  switch (node.type) {
    case "trigger": {
      return context.input ?? "trigger";
    }

    case "llm": {
      const prompt = cfg.prompt
        ? String(evalExpression(cfg.prompt, context))
        : String(context.lastOutput ?? "");
      const res = await runAI("openai", {
        prompt,
        systemPrompt: cfg.systemPrompt,
        model: cfg.model,
        temperature: cfg.temperature,
        maxTokens: cfg.maxTokens,
      });
      return res.text;
    }

    case "huggingface": {
      const prompt = cfg.prompt
        ? String(evalExpression(cfg.prompt, context))
        : String(context.lastOutput ?? "");
      const res = await runAI("huggingface", {
        prompt,
        systemPrompt: cfg.systemPrompt,
        model: cfg.model,
        temperature: cfg.temperature,
        maxTokens: cfg.maxTokens,
        task: cfg.task,
      });
      return res.text;
    }

    case "transform": {
      const expr = cfg.expression ?? "{{lastOutput}}";
      return evalExpression(expr, context);
    }

    case "condition": {
      const field = cfg.conditionField ?? "lastOutput";
      const val = String(
        field.split(".").reduce((obj: unknown, k) => {
          if (obj && typeof obj === "object") return (obj as Record<string, unknown>)[k];
          return undefined;
        }, context as unknown) ?? ""
      );
      const cond = cfg.conditionValue ?? "";
      switch (cfg.conditionOperator) {
        case "eq": return val === cond ? "true" : "false";
        case "neq": return val !== cond ? "true" : "false";
        case "contains": return val.includes(cond) ? "true" : "false";
        case "gt": return Number(val) > Number(cond) ? "true" : "false";
        case "lt": return Number(val) < Number(cond) ? "true" : "false";
        default: return val ? "true" : "false";
      }
    }

    case "output": {
      const key = cfg.outputKey ?? "result";
      return { [key]: context.lastOutput };
    }

    default:
      return context.lastOutput;
  }
}

// ─── Topological sort (Kahn's algorithm) ─────────────────────────────────────
function topoSort(pipeline: Pipeline): string[] {
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const node of pipeline.nodes) {
    inDegree.set(node.id, 0);
    adj.set(node.id, []);
  }
  for (const edge of pipeline.edges) {
    adj.get(edge.source)?.push(edge.target);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  }

  const queue = pipeline.nodes
    .filter((n) => (inDegree.get(n.id) ?? 0) === 0)
    .map((n) => n.id);
  const order: string[] = [];

  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(id);
    for (const neighbor of adj.get(id) ?? []) {
      const deg = (inDegree.get(neighbor) ?? 1) - 1;
      inDegree.set(neighbor, deg);
      if (deg === 0) queue.push(neighbor);
    }
  }
  return order;
}

// ─── Main executor ────────────────────────────────────────────────────────────
export async function executePipeline(
  pipeline: Pipeline,
  input?: unknown,
  trigger: "manual" | "schedule" = "manual"
): Promise<PipelineRun> {
  const runId = uuid();
  const logs: RunLog[] = [];
  const context: Record<string, unknown> = { input, lastOutput: input };

  const run: PipelineRun = {
    id: runId,
    pipelineId: pipeline.id,
    pipelineName: pipeline.name,
    status: "running",
    trigger,
    startedAt: new Date().toISOString(),
    logs,
  };
  upsertRun(run);

  const order = topoSort(pipeline);
  const nodeMap = new Map(pipeline.nodes.map((n) => [n.id, n]));

  for (const nodeId of order) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;

    const t0 = Date.now();
    const log: RunLog = {
      nodeId,
      nodeLabel: node.label,
      status: "running",
      input: context.lastOutput,
      timestamp: new Date().toISOString(),
    };

    try {
      const output = await executeNode(node, context);
      context[nodeId] = output;
      context.lastOutput = output;
      log.status = "success";
      log.output = output;
    } catch (err) {
      log.status = "failed";
      log.error = err instanceof Error ? err.message : String(err);
      run.status = "failed";
      run.error = log.error;
      run.finishedAt = new Date().toISOString();
      logs.push({ ...log, durationMs: Date.now() - t0 });
      upsertRun(run);
      return run;
    }

    log.durationMs = Date.now() - t0;
    logs.push(log);
  }

  run.status = "success";
  run.result = context.lastOutput;
  run.finishedAt = new Date().toISOString();
  upsertRun(run);
  return run;
}
