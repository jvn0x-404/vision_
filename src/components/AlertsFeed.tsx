import React from "react";
import { BellRing } from "lucide-react";
import type { AlertItem } from "../types/visionguard";

interface AlertsFeedProps {
  alerts: AlertItem[];
}

const SEV_STYLES: Record<AlertItem["severity"], string> = {
  high: "border-rose-700/70 bg-rose-950/60 text-rose-200",
  medium: "border-amber-700/70 bg-amber-950/60 text-amber-200",
  info: "border-sky-800/70 bg-sky-950/50 text-sky-200",
};

export const AlertsFeed: React.FC<AlertsFeedProps> = ({ alerts }) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <BellRing className="h-4 w-4 text-amber-400" />
          <span>Perception Alerts</span>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">{alerts.length} recent</span>
      </div>

      {alerts.length === 0 ? (
        <div className="rounded-lg bg-slate-950/70 p-4 text-center text-xs text-slate-500">
          No active perception alerts.
        </div>
      ) : (
        <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto text-xs">
          {alerts.map((alert, idx) => (
            <li
              key={`${alert.type}-${alert.timestamp_ms}-${idx}`}
              className={`rounded-lg border p-2.5 ${SEV_STYLES[alert.severity]}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold uppercase tracking-wide text-[11px]">
                  {alert.type.replace(/_/g, " ")}
                </span>
                <span className="rounded bg-black/30 px-1.5 py-0.5 text-[10px] uppercase">
                  {alert.severity}
                </span>
              </div>
              <p className="mt-1 text-slate-100">{alert.message}</p>
              <div className="mt-1 flex flex-wrap gap-2 text-[10px] opacity-80">
                {Array.isArray(alert.evidence?.track_ids) &&
                  alert.evidence.track_ids.length > 0 && (
                    <span>
                      Tracks: {(alert.evidence.track_ids as number[]).map((t) => `#${t}`).join(", ")}
                    </span>
                  )}
                {Array.isArray(alert.evidence?.frame_ids) && (
                  <span>
                    Frames: {(alert.evidence.frame_ids as number[]).join(", ")}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
