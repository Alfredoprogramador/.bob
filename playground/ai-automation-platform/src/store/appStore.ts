// ─── Client-side state with Zustand ──────────────────────────────────────────
import { create } from "zustand";
import { Pipeline, PipelineRun } from "@/lib/types";

interface AppState {
  pipelines: Pipeline[];
  runs: PipelineRun[];
  selectedPipelineId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setSelectedPipeline: (id: string | null) => void;
  fetchPipelines: () => Promise<void>;
  fetchRuns: (pipelineId?: string) => Promise<void>;
  createPipeline: (data: Partial<Pipeline>) => Promise<Pipeline>;
  updatePipeline: (id: string, data: Partial<Pipeline>) => Promise<Pipeline>;
  deletePipeline: (id: string) => Promise<void>;
  runPipeline: (id: string, input?: unknown) => Promise<PipelineRun>;
}

export const useAppStore = create<AppState>((set, get) => ({
  pipelines: [],
  runs: [],
  selectedPipelineId: null,
  isLoading: false,
  error: null,

  setSelectedPipeline: (id) => set({ selectedPipelineId: id }),

  fetchPipelines: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/pipelines");
      const data = await res.json();
      set({ pipelines: data, isLoading: false });
    } catch (e) {
      set({ error: String(e), isLoading: false });
    }
  },

  fetchRuns: async (pipelineId?: string) => {
    const url = pipelineId ? `/api/runs?pipelineId=${pipelineId}` : "/api/runs";
    try {
      const res = await fetch(url);
      const data = await res.json();
      set({ runs: data });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  createPipeline: async (data) => {
    const res = await fetch("/api/pipelines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const pipeline = await res.json();
    set((s) => ({ pipelines: [...s.pipelines, pipeline] }));
    return pipeline;
  },

  updatePipeline: async (id, data) => {
    const res = await fetch(`/api/pipelines/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const updated = await res.json();
    set((s) => ({
      pipelines: s.pipelines.map((p) => (p.id === id ? updated : p)),
    }));
    return updated;
  },

  deletePipeline: async (id) => {
    await fetch(`/api/pipelines/${id}`, { method: "DELETE" });
    set((s) => ({
      pipelines: s.pipelines.filter((p) => p.id !== id),
      selectedPipelineId: s.selectedPipelineId === id ? null : s.selectedPipelineId,
    }));
  },

  runPipeline: async (id, input) => {
    const res = await fetch(`/api/pipelines/${id}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input }),
    });
    const run = await res.json();
    set((s) => ({ runs: [run, ...s.runs] }));
    return run;
  },
}));
