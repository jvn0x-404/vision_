import React from "react";
import { BarChart3 } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnalyticsInfo } from "../types/visionguard";

interface TrafficAnalyticsProps {
  analytics?: AnalyticsInfo;
}

export const TrafficAnalytics: React.FC<TrafficAnalyticsProps> = ({ analytics }) => {
  const entries = Object.entries(analytics?.counts_by_class ?? {}).map(([cls, count]) => ({
    name: cls.replace(/_/g, " "),
    count,
  }));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <BarChart3 className="h-4 w-4 text-emerald-400" />
          <span>Traffic Analytics</span>
        </div>
        <div className="flex gap-3 text-xs text-slate-400">
          <span>
            Unique Tracks:{" "}
            <strong className="text-slate-100 tabular-nums">
              {analytics?.unique_tracks ?? 0}
            </strong>
          </span>
          <span>
            Ego Lane:{" "}
            <strong className="text-amber-300 tabular-nums">
              {analytics?.ego_lane_vehicles ?? 0}
            </strong>
          </span>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="flex h-36 items-center justify-center rounded-lg bg-slate-950/70 text-xs text-slate-500">
          Waiting for detections...
        </div>
      ) : (
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={entries} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
