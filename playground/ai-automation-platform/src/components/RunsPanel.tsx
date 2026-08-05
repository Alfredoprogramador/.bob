"use client";

import { PipelineRun, RunLog } from "@/lib/types";
import { cn, formatDuration, formatDate, STATUS_COLORS } from "@/lib/utils";
import { CheckCircle, XCircle, Clock, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[status] ?? "bg-gray-100 text-gray-700")}>
      {status}
    </span>
  );
}

function LogRow({ log }: { log: RunLog }) {
  const [open, setOpen] = useState(false);
  const icon = {
    success: <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />,
    failed: <XCircle className="w-4 h-4 text-red-600 shrink-0" />,
    running: <Loader2 className="w-4 h-4 text-blue-600 shrink-0 animate-spin" />,
    skipped: <Clock className="w-4 h-4 text-gray-400 shrink-0" />,
  }[log.status];

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center gap-3 px-3 py-2 text-sm bg-white hover:bg-gray-50"
        onClick={() => setOpen(!open)}
      >
        {icon}
        <span className="font-medium flex-1 text-left">{log.nodeLabel}</span>
        <StatusBadge status={log.status} />
        <span className="text-xs text-muted-foreground">{formatDuration(log.durationMs)}</span>
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </button>
      {open && (
        <div className="bg-gray-50 border-t px-3 py-3 text-xs font-mono space-y-2">
          {log.error && (
            <div className="text-red-700 bg-red-50 rounded p-2 whitespace-pre-wrap">{log.error}</div>
          )}
          {log.output != null && (
            <div>
              <div className="text-muted-foreground mb-1">Output:</div>
              <div className="bg-white rounded border p-2 whitespace-pre-wrap max-h-48 overflow-y-auto">
                {typeof log.output === "string" ? log.output : JSON.stringify(log.output, null, 2)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface RunDetailProps {
  run: PipelineRun;
}

export function RunDetail({ run }: RunDetailProps) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center gap-3 flex-wrap">
        <StatusBadge status={run.status} />
        <span className="text-sm text-muted-foreground">
          Started: {formatDate(run.startedAt)}
        </span>
        {run.finishedAt && (
          <span className="text-sm text-muted-foreground">
            Duration:{" "}
            {formatDuration(
              new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime()
            )}
          </span>
        )}
        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded capitalize">
          {run.trigger}
        </span>
      </div>

      <div className="space-y-2">
        {run.logs.map((log, i) => (
          <LogRow key={i} log={log} />
        ))}
      </div>

      {run.result != null && (
        <div className="border rounded-lg overflow-hidden">
          <div className="bg-green-50 border-b px-3 py-2 text-xs font-semibold text-green-800">
            Final Result
          </div>
          <div className="p-3 text-xs font-mono whitespace-pre-wrap bg-white">
            {typeof run.result === "string" ? run.result : JSON.stringify(run.result, null, 2)}
          </div>
        </div>
      )}

      {run.error && (
        <div className="border border-red-200 rounded-lg overflow-hidden">
          <div className="bg-red-50 border-b px-3 py-2 text-xs font-semibold text-red-800">
            Error
          </div>
          <div className="p-3 text-xs font-mono whitespace-pre-wrap text-red-700 bg-white">
            {run.error}
          </div>
        </div>
      )}
    </div>
  );
}

interface RunsListProps {
  runs: PipelineRun[];
  selectedRunId?: string;
  onSelect: (run: PipelineRun) => void;
}

export function RunsList({ runs, selectedRunId, onSelect }: RunsListProps) {
  if (runs.length === 0) {
    return (
      <div className="text-center text-muted-foreground text-sm py-12">
        No runs yet. Click <strong>Run Now</strong> in the editor.
      </div>
    );
  }
  return (
    <div className="divide-y">
      {runs.map((run) => (
        <button
          key={run.id}
          className={cn(
            "w-full flex items-center gap-3 px-4 py-3 text-sm text-left hover:bg-gray-50 transition-colors",
            selectedRunId === run.id && "bg-blue-50"
          )}
          onClick={() => onSelect(run)}
        >
          <StatusBadge status={run.status} />
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate">{run.pipelineName}</div>
            <div className="text-xs text-muted-foreground">{formatDate(run.startedAt)}</div>
          </div>
          <span className="text-xs text-muted-foreground capitalize">{run.trigger}</span>
        </button>
      ))}
    </div>
  );
}
