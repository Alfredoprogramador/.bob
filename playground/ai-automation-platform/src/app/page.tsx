"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/appStore";
import { Pipeline, PipelineRun } from "@/lib/types";
import { PipelineEditor } from "@/components/PipelineEditor";
import { RunsList, RunDetail } from "@/components/RunsPanel";
import { Button } from "@/components/ui/button";
import { cn, STATUS_COLORS, formatDate } from "@/lib/utils";
import {
  Plus,
  Trash2,
  Zap,
  LayoutDashboard,
  GitBranch,
  History,
  Settings,
} from "lucide-react";

// ─── New Pipeline Modal ───────────────────────────────────────────────────────

function NewPipelineModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, desc: string) => void;
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm flex flex-col gap-4">
        <h2 className="text-lg font-semibold">New Pipeline</h2>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Name</label>
          <input
            className="input"
            placeholder="My Automation Pipeline"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Description</label>
          <input
            className="input"
            placeholder="What does this pipeline do?"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { if (name.trim()) onCreate(name.trim(), desc.trim()); }}>
            Create
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

type Tab = "editor" | "runs";

export default function Home() {
  const {
    pipelines,
    runs,
    selectedPipelineId,
    isLoading,
    fetchPipelines,
    fetchRuns,
    createPipeline,
    updatePipeline,
    deletePipeline,
    runPipeline,
    setSelectedPipeline,
  } = useAppStore();

  const [tab, setTab] = useState<Tab>("editor");
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedRun, setSelectedRun] = useState<PipelineRun | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    fetchPipelines();
    fetchRuns();
  }, [fetchPipelines, fetchRuns]);

  const activePipeline = pipelines.find((p) => p.id === selectedPipelineId);
  const pipelineRuns = runs.filter((r) => r.pipelineId === selectedPipelineId);

  const handleCreate = async (name: string, desc: string) => {
    const p = await createPipeline({ name, description: desc });
    setSelectedPipeline(p.id);
    setShowNewModal(false);
  };

  const handleSave = async (updated: Pipeline) => {
    await updatePipeline(updated.id, updated);
  };

  const handleRun = async (input?: string) => {
    if (!selectedPipelineId) return;
    setIsRunning(true);
    try {
      const run = await runPipeline(selectedPipelineId, input);
      setSelectedRun(run);
      setTab("runs");
      await fetchRuns();
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <nav className="w-60 border-r bg-gray-50 flex flex-col">
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-4 border-b">
          <Zap className="w-5 h-5 text-primary" />
          <span className="font-bold text-sm">AI Pipelines</span>
        </div>

        {/* Nav items */}
        <div className="flex flex-col gap-1 px-2 py-3">
          <NavItem
            icon={<LayoutDashboard className="w-4 h-4" />}
            label="Pipelines"
            active
          />
        </div>

        {/* Pipeline list */}
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          <div className="flex items-center justify-between px-2 py-1 mb-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              My Pipelines
            </span>
            <button
              className="text-muted-foreground hover:text-primary"
              onClick={() => setShowNewModal(true)}
              title="New pipeline"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {isLoading && (
            <p className="text-xs text-muted-foreground px-2 py-2">Loading…</p>
          )}

          {pipelines.map((p) => (
            <button
              key={p.id}
              className={cn(
                "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-left hover:bg-white transition-colors group",
                selectedPipelineId === p.id && "bg-white font-semibold text-primary border border-border"
              )}
              onClick={() => setSelectedPipeline(p.id)}
            >
              <GitBranch className="w-3.5 h-3.5 shrink-0 opacity-60" />
              <span className="truncate flex-1">{p.name}</span>
              <span className={cn("text-xs px-1.5 py-0.5 rounded-full", STATUS_COLORS[p.status])}>
                {p.status}
              </span>
              <button
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive ml-1"
                onClick={(e) => { e.stopPropagation(); deletePipeline(p.id); }}
                title="Delete pipeline"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </button>
          ))}

          {!isLoading && pipelines.length === 0 && (
            <div className="text-xs text-muted-foreground px-3 py-4 text-center">
              No pipelines yet.
              <br />
              <button className="text-primary underline mt-1" onClick={() => setShowNewModal(true)}>
                Create one
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-3">
          <a
            href="http://localhost:3000/api/queue-dashboard"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <Settings className="w-3.5 h-3.5" />
            Queue Dashboard
          </a>
        </div>
      </nav>

      {/* ── Main content ──────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activePipeline ? (
          <>
            {/* Header */}
            <header className="border-b px-6 py-3 flex items-center gap-4 bg-white shrink-0">
              <div className="flex-1 min-w-0">
                <h1 className="font-semibold text-base truncate">{activePipeline.name}</h1>
                {activePipeline.description && (
                  <p className="text-xs text-muted-foreground truncate">{activePipeline.description}</p>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                Updated {formatDate(activePipeline.updatedAt)}
              </span>

              {/* Tabs */}
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                <TabButton active={tab === "editor"} onClick={() => setTab("editor")}>
                  <GitBranch className="w-3.5 h-3.5 mr-1" /> Editor
                </TabButton>
                <TabButton active={tab === "runs"} onClick={() => setTab("runs")}>
                  <History className="w-3.5 h-3.5 mr-1" /> Runs ({pipelineRuns.length})
                </TabButton>
              </div>
            </header>

            {/* Editor / Runs panel */}
            <div className="flex-1 overflow-hidden">
              {tab === "editor" && (
                <PipelineEditor
                  pipeline={activePipeline}
                  onSave={handleSave}
                  onRun={handleRun}
                  isRunning={isRunning}
                />
              )}
              {tab === "runs" && (
                <div className="flex h-full">
                  <div className="w-80 border-r overflow-y-auto">
                    <RunsList
                      runs={pipelineRuns}
                      selectedRunId={selectedRun?.id}
                      onSelect={setSelectedRun}
                    />
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    {selectedRun ? (
                      <RunDetail run={selectedRun} />
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                        Select a run to view details
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center gap-6 text-center px-8">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Zap className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold mb-2">AI Automation Platform</h2>
              <p className="text-muted-foreground text-sm max-w-md">
                Build visual pipelines that chain OpenAI and HuggingFace models.
                Create triggers, LLM nodes, transforms, conditions, and outputs — then run and monitor everything here.
              </p>
            </div>
            <Button onClick={() => setShowNewModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Pipeline
            </Button>
          </div>
        )}
      </main>

      {showNewModal && (
        <NewPipelineModal onClose={() => setShowNewModal(false)} onCreate={handleCreate} />
      )}
    </div>
  );
}

function NavItem({
  icon,
  label,
  active = false,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm cursor-default",
        active ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground"
      )}
    >
      {icon}
      {label}
    </div>
  );
}

function TabButton({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "flex items-center text-xs rounded-md px-3 py-1.5 font-medium transition-colors",
        active
          ? "bg-white text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
