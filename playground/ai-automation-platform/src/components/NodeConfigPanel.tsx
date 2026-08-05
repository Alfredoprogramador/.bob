"use client";

import { PipelineNode, NodeConfig, NodeType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useState } from "react";

const OPENAI_MODELS = [
  "gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo",
];

const HF_MODELS: Record<string, string[]> = {
  "text-generation": [
    "mistralai/Mistral-7B-Instruct-v0.2",
    "HuggingFaceH4/zephyr-7b-beta",
    "microsoft/phi-2",
  ],
  summarization: ["facebook/bart-large-cnn", "sshleifer/distilbart-cnn-12-6"],
  "text-classification": [
    "distilbert-base-uncased-finetuned-sst-2-english",
    "cardiffnlp/twitter-roberta-base-sentiment",
  ],
  translation: [
    "Helsinki-NLP/opus-mt-en-pt",
    "Helsinki-NLP/opus-mt-pt-en",
    "Helsinki-NLP/opus-mt-en-es",
  ],
};

interface NodeConfigPanelProps {
  node: PipelineNode;
  onUpdate: (config: NodeConfig, label: string) => void;
  onClose: () => void;
}

export function NodeConfigPanel({ node, onUpdate, onClose }: NodeConfigPanelProps) {
  const [label, setLabel] = useState(node.label);
  const [config, setConfig] = useState<NodeConfig>({ ...node.config });

  const set = (key: keyof NodeConfig, value: unknown) =>
    setConfig((c) => ({ ...c, [key]: value }));

  const apply = () => onUpdate(config, label);

  return (
    <aside className="w-72 border-l bg-white p-4 overflow-y-auto flex flex-col gap-4 shrink-0">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Configure Node</h3>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Label */}
      <Field label="Label">
        <input
          className="input"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </Field>

      {/* LLM Config */}
      {node.type === "llm" && (
        <>
          <Field label="Model">
            <select className="input" value={config.model ?? "gpt-4o-mini"} onChange={(e) => set("model", e.target.value)}>
              {OPENAI_MODELS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="System Prompt">
            <textarea className="input h-20 resize-none" value={config.systemPrompt ?? ""} onChange={(e) => set("systemPrompt", e.target.value)} placeholder="You are a helpful assistant…" />
          </Field>
          <Field label="Prompt Template">
            <textarea className="input h-24 resize-none font-mono text-xs" value={config.prompt ?? ""} onChange={(e) => set("prompt", e.target.value)} placeholder="Use {{lastOutput}} or {{nodeId}} to reference previous outputs" />
          </Field>
          <Field label={`Temperature: ${config.temperature ?? 0.7}`}>
            <input type="range" min="0" max="2" step="0.1" value={config.temperature ?? 0.7} onChange={(e) => set("temperature", parseFloat(e.target.value))} className="w-full" />
          </Field>
          <Field label="Max Tokens">
            <input type="number" className="input" value={config.maxTokens ?? 1024} onChange={(e) => set("maxTokens", parseInt(e.target.value))} />
          </Field>
        </>
      )}

      {/* HuggingFace Config */}
      {node.type === "huggingface" && (
        <>
          <Field label="Task">
            <select className="input" value={config.task ?? "text-generation"} onChange={(e) => set("task", e.target.value)}>
              <option value="text-generation">Text Generation</option>
              <option value="summarization">Summarization</option>
              <option value="text-classification">Classification</option>
              <option value="translation">Translation</option>
            </select>
          </Field>
          <Field label="Model">
            <select className="input" value={config.model ?? ""} onChange={(e) => set("model", e.target.value)}>
              {(HF_MODELS[config.task ?? "text-generation"] ?? []).map((m) => (
                <option key={m} value={m}>{m.split("/")[1]}</option>
              ))}
            </select>
          </Field>
          <Field label="Prompt Template">
            <textarea className="input h-24 resize-none font-mono text-xs" value={config.prompt ?? ""} onChange={(e) => set("prompt", e.target.value)} placeholder="{{lastOutput}}" />
          </Field>
          {(config.task === "text-generation" || !config.task) && (
            <Field label={`Temperature: ${config.temperature ?? 0.7}`}>
              <input type="range" min="0" max="2" step="0.1" value={config.temperature ?? 0.7} onChange={(e) => set("temperature", parseFloat(e.target.value))} className="w-full" />
            </Field>
          )}
        </>
      )}

      {/* Transform Config */}
      {node.type === "transform" && (
        <Field label="Expression">
          <textarea className="input h-24 resize-none font-mono text-xs" value={config.expression ?? ""} onChange={(e) => set("expression", e.target.value)} placeholder="e.g. Summary: {{lastOutput}}" />
        </Field>
      )}

      {/* Condition Config */}
      {node.type === "condition" && (
        <>
          <Field label="Field">
            <input className="input" value={config.conditionField ?? "lastOutput"} onChange={(e) => set("conditionField", e.target.value)} />
          </Field>
          <Field label="Operator">
            <select className="input" value={config.conditionOperator ?? "contains"} onChange={(e) => set("conditionOperator", e.target.value as NodeConfig["conditionOperator"])}>
              <option value="eq">equals</option>
              <option value="neq">not equals</option>
              <option value="contains">contains</option>
              <option value="gt">greater than</option>
              <option value="lt">less than</option>
            </select>
          </Field>
          <Field label="Value">
            <input className="input" value={config.conditionValue ?? ""} onChange={(e) => set("conditionValue", e.target.value)} />
          </Field>
        </>
      )}

      {/* Output Config */}
      {node.type === "output" && (
        <Field label="Output Key">
          <input className="input" value={config.outputKey ?? "result"} onChange={(e) => set("outputKey", e.target.value)} />
        </Field>
      )}

      {/* Trigger / no config */}
      {node.type === "trigger" && (
        <p className="text-sm text-muted-foreground">
          Trigger node — receives pipeline input and passes it downstream.
        </p>
      )}

      <Button className="mt-auto" onClick={apply}>Apply Changes</Button>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
