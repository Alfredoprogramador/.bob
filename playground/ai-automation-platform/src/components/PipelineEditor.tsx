"use client";

import React, { useCallback, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Connection,
  Node,
  Edge,
  NodeTypes,
  Panel,
} from "reactflow";
import "reactflow/dist/style.css";

import { Pipeline, PipelineNode, NodeType, NodeConfig } from "@/lib/types";
import { v4 as uuid } from "uuid";
import { useAppStore } from "@/store/appStore";
import { NodeConfigPanel } from "./NodeConfigPanel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Play,
  Save,
  Plus,
  Zap,
  Brain,
  GitBranch,
  Shuffle,
  Terminal,
  Bot,
} from "lucide-react";

// ─── Custom Node Component ────────────────────────────────────────────────────

const NODE_COLORS: Record<NodeType, string> = {
  trigger: "border-orange-400 bg-orange-50",
  llm: "border-blue-400 bg-blue-50",
  huggingface: "border-purple-400 bg-purple-50",
  transform: "border-yellow-400 bg-yellow-50",
  condition: "border-pink-400 bg-pink-50",
  output: "border-green-400 bg-green-50",
};

const NODE_ICONS: Record<NodeType, React.ReactNode> = {
  trigger: <Zap className="w-4 h-4 text-orange-600" />,
  llm: <Brain className="w-4 h-4 text-blue-600" />,
  huggingface: <Bot className="w-4 h-4 text-purple-600" />,
  transform: <Shuffle className="w-4 h-4 text-yellow-600" />,
  condition: <GitBranch className="w-4 h-4 text-pink-600" />,
  output: <Terminal className="w-4 h-4 text-green-600" />,
};

function CustomNode({ data, selected }: { data: { label: string; nodeType: NodeType }; selected: boolean }) {
  return (
    <div
      className={cn(
        "px-4 py-3 rounded-xl border-2 min-w-[160px] shadow-sm cursor-pointer transition-all",
        NODE_COLORS[data.nodeType] ?? "border-gray-300 bg-white",
        selected && "ring-2 ring-offset-1 ring-primary"
      )}
    >
      <div className="flex items-center gap-2">
        {NODE_ICONS[data.nodeType]}
        <span className="text-sm font-medium text-gray-800 truncate max-w-[120px]">
          {data.label}
        </span>
      </div>
      <div className="text-xs text-gray-500 mt-1 capitalize">{data.nodeType}</div>
    </div>
  );
}

const nodeTypes: NodeTypes = { custom: CustomNode };

// ─── Convert between our types and ReactFlow types ────────────────────────────

function toFlowNodes(nodes: PipelineNode[]): Node[] {
  return nodes.map((n) => ({
    id: n.id,
    type: "custom",
    position: n.position,
    data: { label: n.label, nodeType: n.type, config: n.config },
    selected: false,
  }));
}

function toFlowEdges(edges: { id: string; source: string; target: string }[]): Edge[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    animated: true,
    style: { stroke: "#6366f1" },
  }));
}

// ─── Palette node types ───────────────────────────────────────────────────────

const PALETTE_NODES: { type: NodeType; label: string; description: string }[] = [
  { type: "trigger", label: "Trigger", description: "Start the pipeline" },
  { type: "llm", label: "OpenAI LLM", description: "GPT-4o, GPT-4 mini…" },
  { type: "huggingface", label: "HuggingFace", description: "Open-source models" },
  { type: "transform", label: "Transform", description: "Template expression" },
  { type: "condition", label: "Condition", description: "Branch on value" },
  { type: "output", label: "Output", description: "Capture final result" },
];

// ─── Editor Component ─────────────────────────────────────────────────────────

interface PipelineEditorProps {
  pipeline: Pipeline;
  onSave: (updated: Pipeline) => void;
  onRun: (input?: string) => void;
  isRunning: boolean;
}

export function PipelineEditor({ pipeline, onSave, onRun, isRunning }: PipelineEditorProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(toFlowNodes(pipeline.nodes));
  const [edges, setEdges, onEdgesChange] = useEdgesState(toFlowEdges(pipeline.edges));
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [runInput, setRunInput] = useState("");
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const onConnect = useCallback(
    (params: Connection) =>
      setEdges((eds) =>
        addEdge({ ...params, id: uuid(), animated: true, style: { stroke: "#6366f1" } }, eds)
      ),
    [setEdges]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => setSelectedNodeId(null), []);

  const addNode = (type: NodeType, label: string) => {
    const id = uuid();
    const newNode: Node = {
      id,
      type: "custom",
      position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
      data: { label, nodeType: type, config: {} },
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const updateNodeConfig = (nodeId: string, config: NodeConfig, label: string) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, config, label } }
          : n
      )
    );
  };

  const handleSave = () => {
    const updatedPipeline: Pipeline = {
      ...pipeline,
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.data.nodeType as NodeType,
        label: n.data.label as string,
        config: n.data.config as NodeConfig,
        position: n.position,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
      })),
      updatedAt: new Date().toISOString(),
    };
    onSave(updatedPipeline);
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="flex h-full">
      {/* Sidebar palette */}
      <aside className="w-52 border-r bg-gray-50 p-3 flex flex-col gap-1 shrink-0">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Node Palette
        </p>
        {PALETTE_NODES.map((pn) => (
          <button
            key={pn.type}
            className={cn(
              "flex items-start gap-2 rounded-lg border px-2 py-2 text-left hover:bg-white transition-colors text-sm",
              "border-gray-200 bg-white hover:border-primary"
            )}
            onClick={() => addNode(pn.type, pn.label)}
          >
            {NODE_ICONS[pn.type]}
            <div>
              <div className="font-medium text-gray-800 leading-none">{pn.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{pn.description}</div>
            </div>
          </button>
        ))}

        <div className="mt-auto flex flex-col gap-2 pt-4 border-t">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
            Run Input
          </div>
          <textarea
            className="w-full rounded border border-gray-200 p-2 text-xs font-mono resize-none h-20"
            placeholder='e.g. "Summarize AI trends"'
            value={runInput}
            onChange={(e) => setRunInput(e.target.value)}
          />
          <Button
            size="sm"
            onClick={() => onRun(runInput || undefined)}
            disabled={isRunning}
            className="w-full"
          >
            <Play className="w-3 h-3 mr-1" />
            {isRunning ? "Running…" : "Run Now"}
          </Button>
          <Button size="sm" variant="outline" onClick={handleSave} className="w-full">
            <Save className="w-3 h-3 mr-1" />
            Save
          </Button>
        </div>
      </aside>

      {/* React Flow canvas */}
      <div className="flex-1 relative" ref={reactFlowWrapper}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          fitView
          deleteKeyCode="Delete"
        >
          <Background />
          <Controls />
          <MiniMap nodeColor={(n) => {
            const colors: Record<NodeType, string> = {
              trigger: "#fb923c", llm: "#60a5fa", huggingface: "#c084fc",
              transform: "#facc15", condition: "#f472b6", output: "#4ade80",
            };
            return colors[n.data?.nodeType as NodeType] ?? "#999";
          }} />
          <Panel position="top-right">
            <div className="text-xs text-muted-foreground bg-white/80 px-2 py-1 rounded border">
              Drag nodes to canvas • Connect handles • Delete to remove
            </div>
          </Panel>
        </ReactFlow>
      </div>

      {/* Config panel */}
      {selectedNode && (
        <NodeConfigPanel
          node={{
            id: selectedNode.id,
            type: selectedNode.data.nodeType as NodeType,
            label: selectedNode.data.label as string,
            config: selectedNode.data.config as NodeConfig,
            position: selectedNode.position,
          }}
          onUpdate={(config, label) => updateNodeConfig(selectedNode.id, config, label)}
          onClose={() => setSelectedNodeId(null)}
        />
      )}
    </div>
  );
}
