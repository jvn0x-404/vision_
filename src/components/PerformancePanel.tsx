import React from "react";
import { Cpu } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FrameResult } from "../types/visionguard";

interface PerformancePanelProps {
  frameResult: FrameResult | null;
}

export const PerformancePanel: React.FC<PerformancePanelProps> = ({ frameResult }) => {
  const lat = frameResult?.latency_ms;
  const stageData = lat
    ? [
        { stage: "cap", ms: lat.capture },
        { stage: "env", ms: lat.env },
        { stage: "enh", ms: lat.enhance },
        { stage: "det", ms: lat.detect },
        { stage: "trk", ms: lat.track },
        { stage: "lane", ms: lat.lanes },
        { stage: "drv", ms: lat.drivable },
        { stage: "dep", ms: lat.depth },
      ]
    : [];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Cpu className="h-4 w-4 text-sky-400" />
          <span>Per-Stage Latency &amp; Module Health</span>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          Total: {lat ? `${lat.total.toFixed(1)} ms` : "N/A"}
        </span>
      </div>

      {stageData.length > 0 ? (
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <XAxis dataKey="stage" tick={{ fill: "#94a3b8", fontSize: 10 }} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} />
              <Tooltip
                formatter={(v: number) => [`${v.toFixed(2)} ms`, "Latency"]}
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="ms" fill="#10b981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-32 items-center justify-center rounded-lg bg-slate-950/70 text-xs text-slate-500">
          Start a stream to inspect per-stage latency.
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {Object.entries(frameResult?.module_status ?? {}).map(([mod, status]) => (
          <span
            key={mod}
            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
              status === "ok"
                ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                : status.startsWith("fallback") || status === "baseline"
                ? "bg-amber-950 text-amber-300 border border-amber-800"
                : status === "disabled"
                ? "bg-rose-950/70 text-rose-300 border border-rose-800/70"
                : "bg-slate-950 text-slate-400 border border-slate-800"
            }`}
          >
            {mod}: {status}
          </span>
        ))}
      </div>
    </div>
  );
};
