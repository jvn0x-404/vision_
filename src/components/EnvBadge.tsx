import React, { useState } from "react";
import { CloudFog, CloudRain, Info, Moon, Sun, Zap } from "lucide-react";
import type { EnvLabel, EnvironmentInfo } from "../types/visionguard";

interface EnvBadgeProps {
  environment?: EnvironmentInfo;
}

const STYLE_MAP: Record<EnvLabel, { bg: string; icon: React.ReactNode }> = {
  night: {
    bg: "border-indigo-700/70 bg-indigo-950/80 text-indigo-200",
    icon: <Moon className="h-3.5 w-3.5 text-indigo-300" />,
  },
  glare: {
    bg: "border-amber-600/70 bg-amber-950/80 text-amber-200",
    icon: <Zap className="h-3.5 w-3.5 text-amber-300" />,
  },
  fog: {
    bg: "border-slate-600/70 bg-slate-800/90 text-slate-200",
    icon: <CloudFog className="h-3.5 w-3.5 text-slate-300" />,
  },
  rain: {
    bg: "border-cyan-700/70 bg-cyan-950/80 text-cyan-200",
    icon: <CloudRain className="h-3.5 w-3.5 text-cyan-300" />,
  },
  normal: {
    bg: "border-emerald-700/70 bg-emerald-950/80 text-emerald-200",
    icon: <Sun className="h-3.5 w-3.5 text-emerald-300" />,
  },
};

export const EnvBadge: React.FC<EnvBadgeProps> = ({ environment }) => {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;

  if (!environment) {
    return (
      <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-400">
        Env: N/A
      </span>
    );
  }

  const style = STYLE_MAP[environment.label] ?? STYLE_MAP.normal;

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={() => setPinned((v) => !v)}
        aria-label="Environment condition details"
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium capitalize ${style.bg}`}
      >
        {style.icon}
        <span>{environment.label}</span>
        <span className="opacity-75 tabular-nums">
          ({Math.round(environment.confidence * 100)}%)
        </span>
        <Info className="h-3 w-3 opacity-70" />
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute left-0 sm:left-auto sm:right-0 top-9 z-30 w-64 rounded-xl border border-slate-700 bg-slate-950/95 p-3 text-xs text-slate-200 shadow-xl"
        >
          <div className="mb-2 font-semibold text-sky-300">
            Environment Features (Explainable Rules)
          </div>
          <dl className="grid grid-cols-2 gap-y-1.5 text-[11px]">
            <dt className="text-slate-400">Mean Luminance</dt>
            <dd className="text-right tabular-nums">{environment.brightness.toFixed(1)}</dd>

            <dt className="text-slate-400">Clipped (&gt;240)</dt>
            <dd className="text-right tabular-nums">
              {environment.clipped_highlights_pct.toFixed(2)}%
            </dd>

            <dt className="text-slate-400">Crushed (&lt;15)</dt>
            <dd className="text-right tabular-nums">
              {environment.crushed_shadows_pct.toFixed(2)}%
            </dd>

            <dt className="text-slate-400">Glare Index</dt>
            <dd className="text-right tabular-nums">{environment.glare_index.toFixed(3)}</dd>

            <dt className="text-slate-400">Fog Score</dt>
            <dd className="text-right tabular-nums">{environment.fog_score.toFixed(3)}</dd>

            <dt className="text-slate-400">Rain Score</dt>
            <dd className="text-right tabular-nums">{environment.rain_score.toFixed(3)}</dd>
          </dl>
        </div>
      )}
    </div>
  );
};
