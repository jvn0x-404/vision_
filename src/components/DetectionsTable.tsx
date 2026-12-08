import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus, ScanSearch } from "lucide-react";
import type { DetectionItem } from "../types/visionguard";

interface DetectionsTableProps {
  detections: DetectionItem[];
}

export const DetectionsTable: React.FC<DetectionsTableProps> = ({ detections }) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ScanSearch className="h-4 w-4 text-sky-400" />
          <span>Detections &amp; Tracking</span>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          {detections.length} active
        </span>
      </div>

      {detections.length === 0 ? (
        <div className="rounded-lg bg-slate-950/70 p-4 text-center text-xs text-slate-500">
          No active tracked objects in current frame.
        </div>
      ) : (
        <div className="max-h-60 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="py-1.5 pr-2">ID</th>
                <th className="py-1.5 pr-2">Class</th>
                <th className="py-1.5 pr-2">Conf</th>
                <th className="py-1.5 pr-2">Rel. Depth</th>
                <th className="py-1.5 pr-2">Trend</th>
                <th className="py-1.5 text-right">Ego Lane</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {detections.map((d, idx) => (
                <tr key={`${d.track_id ?? "u"}-${idx}`} className="text-slate-200">
                  <td className="py-1.5 pr-2 font-mono text-sky-300">
                    #{d.track_id ?? "N/A"}
                  </td>
                  <td className="py-1.5 pr-2 capitalize">
                    {(d.class ?? d.raw_label ?? "object").replace(/_/g, " ")}
                  </td>
                  <td className="py-1.5 pr-2 tabular-nums">
                    {(d.conf * 100).toFixed(0)}%
                  </td>
                  <td className="py-1.5 pr-2 tabular-nums">
                    {d.depth_rank !== null ? d.depth_rank.toFixed(2) : "N/A"}
                  </td>
                  <td className="py-1.5 pr-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] ${
                        d.trend === "approaching"
                          ? "bg-rose-950/70 text-rose-300"
                          : d.trend === "receding"
                          ? "bg-emerald-950/70 text-emerald-300"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {d.trend === "approaching" && <ArrowUpRight className="h-3 w-3" />}
                      {d.trend === "receding" && <ArrowDownRight className="h-3 w-3" />}
                      {d.trend === "stable" && <Minus className="h-3 w-3" />}
                      {d.trend}
                    </span>
                  </td>
                  <td className="py-1.5 text-right">
                    {d.in_ego_lane ? (
                      <span className="rounded bg-amber-950/80 px-1.5 py-0.5 text-[11px] text-amber-300">
                        Yes
                      </span>
                    ) : (
                      <span className="text-slate-500">No</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
