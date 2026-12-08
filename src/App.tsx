import React, { useEffect, useState } from "react";
import { Activity, AlertTriangle, Eye, Play, Square } from "lucide-react";
import { api } from "./api/client";
import { AlertsFeed } from "./components/AlertsFeed";
import { DetectionsTable } from "./components/DetectionsTable";
import { EnvBadge } from "./components/EnvBadge";
import { PanelErrorBoundary } from "./components/ErrorBoundary";
import { EvaluationPanel } from "./components/EvaluationPanel";
import { PerformancePanel } from "./components/PerformancePanel";
import { TrafficAnalytics } from "./components/TrafficAnalytics";
import { VideoStage } from "./components/VideoStage";
import { useSessionStream } from "./hooks/useSessionStream";
import type {
  AlertItem,
  AppConfig,
  DisplayMode,
  HealthResponse,
  OverlayToggles,
  ProfileName,
  SourceMode,
} from "./types/visionguard";

export function App() {
  const stream = useSessionStream();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [samples, setSamples] = useState<string[]>([]);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [selectedSource, setSelectedSource] = useState<"file" | "webcam">("file");
  const [selectedSample, setSelectedSample] = useState<string>("night.mp4");
  const [selectedSpeed, setSelectedSpeed] = useState<number>(1.0);
  const [selectedProfile, setSelectedProfile] = useState<ProfileName>("demo");
  const [initError, setInitError] = useState<string | null>(null);
  const [alertHistory, setAlertHistory] = useState<AlertItem[]>([]);

  useEffect(() => {
    const incoming = stream.frameResult?.alerts;
    if (!incoming || incoming.length === 0) return;
    setAlertHistory((prev) => [...incoming, ...prev].slice(0, 25));
  }, [stream.frameResult]);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [h, s, c] = await Promise.all([
          api.getHealth(),
          api.getSamples(),
          api.getConfig(),
        ]);
        if (cancelled) return;
        setHealth(h);
        setSamples(s.samples);
        setConfig(c);
        setSelectedProfile(c.profile);
        if (s.samples.length > 0 && !s.samples.includes(selectedSample)) {
          setSelectedSample(s.samples[0]);
        }
      } catch (err) {
        if (!cancelled) {
          setInitError(err instanceof Error ? err.message : "Backend unavailable");
        }
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDisplayMode = async (display_mode: DisplayMode) => {
    try {
      const updated = await api.updateConfig({ display_mode });
      setConfig(updated);
    } catch {
      // Ignore transient errors
    }
  };

  const handleSourceMode = async (source_mode: SourceMode) => {
    try {
      const updated = await api.updateConfig({ source_mode });
      setConfig(updated);
    } catch {
      // Ignore transient errors
    }
  };

  const handleBufferK = async (buffer_size_k: number) => {
    try {
      const updated = await api.updateConfig({ buffer_size_k });
      setConfig(updated);
    } catch {
      // Ignore transient errors
    }
  };

  const handlePlaybackSpeed = async (speed: number) => {
    setSelectedSpeed(speed);
    try {
      const updated = await api.updateConfig({ playback_speed: speed });
      setConfig(updated);
    } catch {
      // Ignore transient errors
    }
  };

  const handleSampleChange = (sample: string) => {
    setSelectedSample(sample);
  };

  const handleOverlayToggle = async (key: keyof OverlayToggles) => {
    if (!config) return;
    const nextOverlays: OverlayToggles = {
      ...config.overlays,
      [key]: !config.overlays[key],
    };
    setConfig({ ...config, overlays: nextOverlays });
    try {
      const updated = await api.updateConfig({ overlays: nextOverlays });
      setConfig(updated);
    } catch {
      // Keep local toggle state
    }
  };

  const handleToggleYolop = async () => {
    if (!config) return;
    const nextModules = { ...config.modules, lanes_deep: !config.modules.lanes_deep };
    setConfig({ ...config, modules: nextModules });
    try {
      const updated = await api.updateConfig({ modules: nextModules });
      setConfig(updated);
    } catch {
      // Keep local state
    }
  };

  const handleStart = () => {
    setAlertHistory([]);
    stream.start({
      source: selectedSource,
      path: selectedSource === "file" ? `samples/${selectedSample}` : undefined,
      index: 0,
      profile: selectedProfile,
      loop: selectedSource === "file",
      playback_speed: selectedSource === "file" ? selectedSpeed : undefined,
    });
  };

  const fr = stream.frameResult;
  const overlays: OverlayToggles = config?.overlays ?? {
    lanes: true,
    drivable: true,
    boxes: true,
    depth_heatmap: false,
    trajectories: true,
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/90 px-6 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Eye className="h-6 w-6 text-sky-400" />
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">
                VisionGuard AI
              </h1>
              <p className="text-xs text-slate-400">
                Nightography-Inspired Computational Night Vision &amp; Road Perception
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <EnvBadge environment={fr?.environment} />
            <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300">
              Device: <strong className="text-sky-400">{health?.device ?? "..."}</strong>
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 tabular-nums text-slate-300">
              FPS: <strong className="text-emerald-400">{fr ? fr.fps.toFixed(1) : "0.0"}</strong>
            </span>
            <span
              className={`rounded-full px-3 py-1 font-medium ${
                stream.connected
                  ? "bg-emerald-950/80 text-emerald-300 border border-emerald-800"
                  : "bg-slate-900 text-slate-400 border border-slate-800"
              }`}
            >
              {stream.connected ? "LIVE STREAM" : "IDLE"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4 sm:p-6">
        {(initError || stream.error) && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-800/70 bg-rose-950/60 px-4 py-2 text-sm text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{stream.error ?? initError}</span>
          </div>
        )}

        <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value as "file" | "webcam")}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200"
              >
                <option value="file">Sample Clip</option>
                <option value="webcam">Webcam (0)</option>
              </select>

              {selectedSource === "file" && (
                <select
                  value={selectedSample}
                  onChange={(e) => handleSampleChange(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200"
                >
                  {samples.length === 0 ? (
                    <option value="night.mp4">night.mp4</option>
                  ) : (
                    samples.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))
                  )}
                </select>
              )}

              {selectedSource === "file" && (
                <label className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span>Speed:</span>
                  <select
                    aria-label="Playback speed"
                    value={selectedSpeed}
                    onChange={(e) => handlePlaybackSpeed(Number(e.target.value))}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-200"
                  >
                    <option value={0.25}>0.25x</option>
                    <option value={0.5}>0.5x</option>
                    <option value={1}>1x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={2}>2x</option>
                  </select>
                </label>
              )}

              <select
                value={selectedProfile}
                onChange={(e) => setSelectedProfile(e.target.value as ProfileName)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200"
              >
                <option value="demo">Profile: demo</option>
                <option value="live">Profile: live</option>
                <option value="cpu">Profile: cpu</option>
              </select>

              {!stream.streaming ? (
                <button
                  onClick={handleStart}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-1.5 text-sm font-medium text-slate-950 hover:bg-sky-400"
                >
                  <Play className="h-4 w-4" /> Start Stream
                </button>
              ) : (
                <button
                  onClick={() => stream.stop()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-rose-500"
                >
                  <Square className="h-4 w-4" /> Stop
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">View:</span>
              {(["original", "enhanced", "side_by_side"] as DisplayMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => handleDisplayMode(mode)}
                  className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                    (config?.display_mode ?? "side_by_side") === mode
                      ? "bg-sky-500/20 text-sky-300 border border-sky-500/50"
                      : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {mode.replace(/_/g, " ")}
                </button>
              ))}

              <span className="ml-2 text-slate-400">Perception Input:</span>
              {(["original", "enhanced", "baseline"] as SourceMode[]).map((src) => (
                <button
                  key={src}
                  onClick={() => handleSourceMode(src)}
                  className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                    (config?.source_mode ?? "enhanced") === src
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/50"
                      : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {src}
                </button>
              ))}

              <label className="ml-2 flex items-center gap-1.5 text-slate-400">
                <span>K:</span>
                <select
                  value={config?.buffer_size_k ?? 5}
                  onChange={(e) => handleBufferK(Number(e.target.value))}
                  className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-xs text-slate-200"
                >
                  {[3, 4, 5, 6, 7].map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2 text-xs">
            <span className="text-slate-400">Overlays:</span>
            {(
              [
                ["boxes", "Boxes & IDs"],
                ["trajectories", "Trajectories"],
                ["lanes", "Lanes"],
                ["drivable", "Drivable Area"],
                ["depth_heatmap", "Depth Heatmap"],
              ] as Array<[keyof OverlayToggles, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => handleOverlayToggle(key)}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  overlays[key]
                    ? "border border-sky-500/50 bg-sky-500/15 text-sky-300"
                    : "border border-slate-800 bg-slate-950 text-slate-500 hover:text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}

            <button
              onClick={handleToggleYolop}
              className={`ml-auto rounded-md px-2.5 py-1 font-medium ${
                config?.modules.lanes_deep
                  ? "border border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
              }`}
            >
              YOLOP Deep Lanes: {config?.modules.lanes_deep ? "ON" : "OFF (Classical)"}
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <PanelErrorBoundary title="Video Stage">
              <VideoStage
                imageBitmap={stream.imageBitmap}
                frameResult={fr}
                displayMode={config?.display_mode ?? "side_by_side"}
                overlays={overlays}
              />
            </PanelErrorBoundary>
            <PanelErrorBoundary title="Detections & Tracking">
              <DetectionsTable detections={fr?.detections ?? []} />
            </PanelErrorBoundary>
          </div>

          <aside className="flex flex-col gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
                <Activity className="h-4 w-4 text-sky-400" />
                <span>Frame &amp; Enhancement Telemetry</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-950 p-2.5">
                  <div className="text-slate-400">Frame ID</div>
                  <div className="mt-0.5 text-base font-semibold tabular-nums">
                    {fr?.frame_id ?? "N/A"}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950 p-2.5">
                  <div className="text-slate-400">Nightography (K)</div>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums">
                    {fr
                      ? `${fr.enhancement.frames_used}/${fr.enhancement.target_k} (${fr.enhancement.latency_ms.toFixed(1)} ms)`
                      : "N/A"}
                  </div>
                </div>
                <div className="col-span-2 rounded-lg bg-slate-950 p-2.5">
                  <div className="text-slate-400">Dynamic Mask / ECC Alignment</div>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums">
                    {fr
                      ? `${(fr.enhancement.dynamic_pixel_ratio * 100).toFixed(1)}% · ${
                          fr.enhancement.alignment_ok ? "ECC OK" : "ID Fallback"
                        }`
                      : "N/A"}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950 p-2.5">
                  <div className="text-slate-400">Lanes &amp; Ego Offset</div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums">
                    {fr
                      ? fr.lanes.reliable
                        ? `Reliable (${fr.lanes.ego_offset_ratio ?? 0})`
                        : `Unreliable (L:${fr.lanes.left.conf.toFixed(2)} R:${fr.lanes.right.conf.toFixed(2)})`
                      : "N/A"}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950 p-2.5">
                  <div className="text-slate-400">Drivable Area</div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums">
                    {fr
                      ? `${(fr.drivable_area.coverage_ratio * 100).toFixed(1)}% (${fr.drivable_area.source})`
                      : "N/A"}
                  </div>
                </div>
              </div>
            </div>

            <PanelErrorBoundary title="Perception Alerts">
              <AlertsFeed alerts={alertHistory} />
            </PanelErrorBoundary>
            <PanelErrorBoundary title="Traffic Analytics">
              <TrafficAnalytics analytics={fr?.analytics} />
            </PanelErrorBoundary>
            <PanelErrorBoundary title="Performance Panel">
              <PerformancePanel frameResult={fr} />
            </PanelErrorBoundary>
          </aside>
        </div>

        <PanelErrorBoundary title="Evaluation Reports">
          <EvaluationPanel />
        </PanelErrorBoundary>
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 px-6 py-2.5 text-center text-xs text-slate-400">
        Perception alerts, not collision warnings. Relative depth is unitless unless calibrated.
      </footer>
    </div>
  );
}

export default App;
