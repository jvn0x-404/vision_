import React, { useEffect, useRef, useState } from "react";
import type { DisplayMode, FrameResult, OverlayToggles } from "../types/visionguard";

interface VideoStageProps {
  imageBitmap: ImageBitmap | null;
  frameResult: FrameResult | null;
  displayMode: DisplayMode;
  overlays: OverlayToggles;
}

export const VideoStage: React.FC<VideoStageProps> = ({
  imageBitmap,
  frameResult,
  displayMode,
  overlays,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const depthImgRef = useRef<HTMLImageElement | null>(null);
  const [sliderPct, setSliderPct] = useState<number>(50);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!overlays.depth_heatmap || !frameResult?.depth_map_b64) return;
    const img = new Image();
    img.src = `data:image/jpeg;base64,${frameResult.depth_map_b64}`;
    img.onload = () => {
      depthImgRef.current = img;
    };
  }, [overlays.depth_heatmap, frameResult?.depth_map_b64]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageBitmap || imageBitmap.width === 0 || imageBitmap.height === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = frameResult?.frame_width || imageBitmap.width;
    const h = frameResult?.frame_height || (displayMode === "side_by_side" ? imageBitmap.height / 2 : imageBitmap.height);

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const isStacked = displayMode === "side_by_side" && imageBitmap.height >= h * 2;
    try {
      if (isStacked) {
        // Top half = Original, Bottom half = Enhanced
        const splitX = Math.round((sliderPct / 100) * w);
        // Draw Original on left
        if (splitX > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, h);
          ctx.clip();
          ctx.drawImage(imageBitmap, 0, 0, w, h, 0, 0, w, h);
          ctx.restore();
        }
        // Draw Enhanced on right
        if (splitX < w) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(splitX, 0, w - splitX, h);
          ctx.clip();
          ctx.drawImage(imageBitmap, 0, h, w, h, 0, 0, w, h);
          ctx.restore();
        }
        // Divider line
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(splitX, 0);
        ctx.lineTo(splitX, h);
        ctx.stroke();
      } else {
        ctx.drawImage(imageBitmap, 0, 0, w, h);
      }
    } catch {
      // Ignore transient detached bitmap while frame buffer rotates
      return;
    }

    // Draw perception overlays (populated in Phases 4-6)
    if (frameResult) {
      if (overlays.depth_heatmap && depthImgRef.current) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.drawImage(depthImgRef.current, 0, 0, w, h);
        ctx.restore();
      }

      if (overlays.drivable && frameResult.drivable_area.polygon.length >= 3) {
        ctx.save();
        ctx.fillStyle = "rgba(16, 185, 129, 0.20)";
        ctx.strokeStyle = "rgba(16, 185, 129, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        frameResult.drivable_area.polygon.forEach(([x, y], idx) => {
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (overlays.lanes && frameResult.lanes.reliable) {
        const drawLane = (pts: [number, number][], color: string) => {
          if (pts.length < 2) return;
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          pts.forEach(([x, y], i) => {
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.restore();
        };
        drawLane(frameResult.lanes.left.poly, "#38bdf8");
        drawLane(frameResult.lanes.right.poly, "#f59e0b");
      }

      if (overlays.trajectories) {
        frameResult.detections.forEach((det) => {
          if (det.trajectory.length < 2) return;
          ctx.save();
          ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          det.trajectory.forEach(([tx, ty], i) => {
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          });
          ctx.stroke();
          ctx.restore();
        });
      }

      if (overlays.boxes) {
        frameResult.detections.forEach((det) => {
          const [x1, y1, x2, y2] = det.bbox;
          const color = det.in_ego_lane ? "#f43f5e" : "#22d3ee";
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

          const clsName = det.class ?? det.raw_label ?? "obj";
          const label = `#${det.track_id ?? "-"} ${clsName}${
            det.depth_rank !== null && det.depth_rank !== undefined ? ` d:${det.depth_rank.toFixed(2)}` : ""
          }`;
          ctx.font = "600 12px Inter, sans-serif";
          const tw = ctx.measureText(label).width + 10;
          ctx.fillStyle = "rgba(9, 13, 22, 0.85)";
          ctx.fillRect(x1, Math.max(0, y1 - 20), tw, 20);
          ctx.fillStyle = color;
          ctx.fillText(label, x1 + 5, Math.max(14, y1 - 5));
          ctx.restore();
        });
      }
    }
  }, [imageBitmap, frameResult, displayMode, overlays, sliderPct]);

  const handlePointer = (clientX: number, rect: DOMRect) => {
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setSliderPct(pct);
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <div
        className="relative aspect-video w-full select-none"
        onMouseDown={(e) => {
          if (displayMode !== "side_by_side") return;
          setDragging(true);
          handlePointer(e.clientX, e.currentTarget.getBoundingClientRect());
        }}
        onMouseMove={(e) => {
          if (!dragging || displayMode !== "side_by_side") return;
          handlePointer(e.clientX, e.currentTarget.getBoundingClientRect());
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        <canvas ref={canvasRef} className="h-full w-full object-contain" />
        {!imageBitmap && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
            <p className="text-sm font-medium">No active video stream</p>
            <p className="text-xs text-slate-500">
              Select a bundled clip or webcam and click Start Stream.
            </p>
          </div>
        )}
        {displayMode === "side_by_side" && imageBitmap && (
          <>
            <span className="pointer-events-none absolute left-3 top-3 rounded bg-slate-900/80 px-2 py-0.5 text-xs font-medium text-slate-200">
              Original
            </span>
            <span className="pointer-events-none absolute right-3 top-3 rounded bg-sky-900/80 px-2 py-0.5 text-xs font-medium text-sky-200">
              Nightography-Inspired
            </span>
          </>
        )}
      </div>
      {displayMode === "side_by_side" && (
        <div className="flex items-center gap-3 border-t border-slate-800 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
          <span>Comparison Slider</span>
          <input
            type="range"
            min={0}
            max={100}
            value={sliderPct}
            onChange={(e) => setSliderPct(Number(e.target.value))}
            className="w-full accent-sky-400"
            aria-label="Original vs Enhanced slider"
          />
          <span className="w-10 text-right tabular-nums">{Math.round(sliderPct)}%</span>
        </div>
      )}
    </div>
  );
};
