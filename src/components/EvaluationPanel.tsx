import React, { useEffect, useState } from "react";
import { ClipboardCheck, RefreshCw } from "lucide-react";
import { api } from "../api/client";

interface ReportMeta {
  id: string;
  created_at: string;
  git_commit: string;
  hardware: string;
}

export const EvaluationPanel: React.FC = () => {
  const [reports, setReports] = useState<ReportMeta[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [detail, setDetail] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadReports = async () => {
    setError(null);
    try {
      const res = await api.getReports();
      const list = (res.reports ?? []) as unknown as ReportMeta[];
      setReports(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports");
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    api
      .getReport(selectedId)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load report");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const nightEnh = detail?.samples_eval?.enhancement_comparison?.night;
  const trackingDay = detail?.samples_eval?.tracking_continuity?.day_control;
  const trackingNight = detail?.samples_eval?.tracking_continuity?.night;
  const laneRel = detail?.samples_eval?.lane_reliability;
  const envAcc = detail?.samples_eval?.environment_accuracy;
  const bdd = detail?.bdd100k;
  const demoLat = detail?.latency_benchmark?.demo;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ClipboardCheck className="h-4 w-4 text-sky-400" />
          <span>Measured Evaluation Reports (Original vs Baseline vs Enhanced)</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {reports.length > 0 && (
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} ({r.git_commit})
                </option>
              ))}
            </select>
          )}
          <button
            onClick={loadReports}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-300 hover:text-white"
          >
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-lg border border-rose-800 bg-rose-950/50 p-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {!detail ? (
        <div className="rounded-lg bg-slate-950/70 p-4 text-center text-xs text-slate-500">
          No evaluation report loaded. Run <code className="text-sky-300">make eval</code> to generate a report.
        </div>
      ) : (
        <div className="flex flex-col gap-4 text-xs">
          <div className="flex flex-wrap gap-3 rounded-lg bg-slate-950/80 p-2.5 text-[11px] text-slate-400">
            <span>Run: <strong className="text-slate-200">{detail.run_id}</strong></span>
            <span>Commit: <strong className="text-slate-200">{detail.git_commit}</strong></span>
            <span>Config Hash: <strong className="text-slate-200">{detail.config_hash}</strong></span>
            <span>Env Accuracy: <strong className="text-emerald-300">{envAcc?.overall_accuracy_pct ?? "N/A"}%</strong></span>
            <span>
              Demo Mean FPS: <strong className="text-sky-300">{demoLat?.end_to_end_fps_mean ?? "N/A"}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {nightEnh && (
              <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <div className="mb-2 font-semibold text-slate-300">Night Clip Enhancement Quality</div>
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-1 pr-2">Mode</th>
                      <th className="py-1 pr-2">Entropy</th>
                      <th className="py-1 pr-2">Contrast</th>
                      <th className="py-1 pr-2">Flicker ↓</th>
                      <th className="py-1 pr-2">Ghosting</th>
                      <th className="py-1">Invented Edge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {(["original", "baseline", "enhanced"] as const).map((m) => (
                      <tr key={m}>
                        <td className="py-1 pr-2 font-medium capitalize text-sky-300">{m}</td>
                        <td className="py-1 pr-2 tabular-nums">{nightEnh[m]?.entropy ?? "N/A"}</td>
                        <td className="py-1 pr-2 tabular-nums">{nightEnh[m]?.rms_contrast ?? "N/A"}</td>
                        <td className="py-1 pr-2 tabular-nums">{nightEnh[m]?.temporal_flicker ?? "N/A"}</td>
                        <td className="py-1 pr-2 tabular-nums">{nightEnh[m]?.ghosting_proxy ?? "N/A"}</td>
                        <td className="py-1 tabular-nums">{nightEnh[m]?.invented_structure_ratio ?? "N/A"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-2 font-semibold text-slate-300">
                Tracking Continuity &amp; Lane Reliability
              </div>
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-1 pr-2">Clip / Mode</th>
                    <th className="py-1 pr-2">Mean Track Len</th>
                    <th className="py-1 pr-2">ID Switch Proxy/100f</th>
                    <th className="py-1">Lane Reliable %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(
                    [
                      ["day_control", "original", trackingDay?.original],
                      ["day_control", "enhanced", trackingDay?.enhanced],
                      ["night", "original", trackingNight?.original],
                      ["night", "enhanced", trackingNight?.enhanced],
                    ] as const
                  ).map(([clip, mode, trk]) => (
                    <tr key={`${clip}-${mode}`}>
                      <td className="py-1 pr-2 text-slate-200">
                        {clip} ({mode})
                      </td>
                      <td className="py-1 pr-2 tabular-nums">
                        {trk?.mean_track_length_frames ?? "N/A"}
                      </td>
                      <td className="py-1 pr-2 tabular-nums">
                        {trk?.id_switches_per_100f_proxy ?? "N/A"}
                      </td>
                      <td className="py-1 tabular-nums">
                        {laneRel?.[clip]?.[mode]?.reliable_rate_pct ?? "N/A"}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {bdd && (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-1 font-semibold text-slate-300">
                BDD100K Detection &amp; Segmentation ({bdd.status})
              </div>
              <p className="text-[11px] text-slate-400">
                {bdd.note ?? "Evaluated on local BDD100K held-out split."} (mAP@0.5:{" "}
                {bdd.detection?.enhanced?.mAP_50 ?? "N/A"}, Lane F1:{" "}
                {bdd.lanes_f1?.enhanced ?? "N/A"}, Drivable IoU:{" "}
                {bdd.drivable_iou?.enhanced ?? "N/A"})
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
