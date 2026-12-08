export type ProfileName = "demo" | "live" | "eval" | "cpu";
export type SourceMode = "original" | "enhanced" | "baseline";
export type DisplayMode = "original" | "enhanced" | "side_by_side";
export type EnvLabel = "night" | "glare" | "fog" | "rain" | "normal";

export interface ModuleToggles {
  enhance: boolean;
  env: boolean;
  detector: boolean;
  tracker: boolean;
  lanes: boolean;
  lanes_deep: boolean;
  drivable: boolean;
  depth: boolean;
  analytics: boolean;
  alerts: boolean;
}

export interface OverlayToggles {
  lanes: boolean;
  drivable: boolean;
  boxes: boolean;
  depth_heatmap: boolean;
  trajectories: boolean;
}

export interface AppConfig {
  profile: ProfileName;
  process_width: number;
  process_height: number;
  source_mode: SourceMode;
  display_mode: DisplayMode;
  default_sample: string;
  loop_video: boolean;
  playback_speed: number;
  buffer_size_k: number;
  depth_interval_n: number;
  modules: ModuleToggles;
  overlays: OverlayToggles;
}

export interface EnvironmentInfo {
  label: EnvLabel;
  confidence: number;
  brightness: number;
  clipped_highlights_pct: number;
  crushed_shadows_pct: number;
  glare_index: number;
  fog_score: number;
  rain_score: number;
}

export interface EnhancementInfo {
  mode: string;
  reference_frame: number;
  frames_used: number;
  target_k: number;
  dynamic_pixel_ratio: number;
  alignment_ok: boolean;
  noise_estimate: number;
  latency_ms: number;
}

export interface DetectionItem {
  track_id: number | null;
  class: string;
  raw_label: string;
  bbox: [number, number, number, number];
  conf: number;
  depth_rank: number | null;
  trend: "approaching" | "receding" | "stable";
  in_ego_lane: boolean;
  trajectory: [number, number][];
}

export interface LanePoly {
  poly: [number, number][];
  coeffs: number[];
  conf: number;
}

export interface LanesInfo {
  left: LanePoly;
  right: LanePoly;
  ego_offset_ratio: number | null;
  reliable: boolean;
  source: "classical" | "yolop" | "disabled";
}

export interface DrivableAreaInfo {
  mask_ref: string | null;
  polygon: [number, number][];
  coverage_ratio: number;
  source: "yolop" | "classical" | "disabled";
}

export interface AnalyticsInfo {
  counts_by_class: Record<string, number>;
  counts_per_min: Record<string, number>;
  unique_tracks: number;
  ego_lane_vehicles: number;
}

export interface AlertItem {
  type: string;
  severity: "info" | "medium" | "high";
  message: string;
  evidence: Record<string, unknown>;
  timestamp_ms: number;
}

export interface LatencyBreakdown {
  capture: number;
  env: number;
  enhance: number;
  detect: number;
  track: number;
  lanes: number;
  drivable: number;
  depth: number;
  analytics: number;
  total: number;
}

export interface FrameResult {
  frame_id: number;
  timestamp_ms: number;
  source: SourceMode;
  display_mode: DisplayMode;
  frame_width: number;
  frame_height: number;
  fps: number;
  environment: EnvironmentInfo;
  enhancement: EnhancementInfo;
  detections: DetectionItem[];
  lanes: LanesInfo;
  drivable_area: DrivableAreaInfo;
  depth_map_b64?: string | null;
  analytics: AnalyticsInfo;
  alerts: AlertItem[];
  latency_ms: LatencyBreakdown;
  module_status: Record<string, string>;
}

export interface SessionInfo {
  session_id: string;
  source: string;
  path_or_index: string;
  profile: ProfileName;
  state: "created" | "running" | "stopped" | "completed" | "error";
  frames_processed: number;
  fps: number;
  error?: string | null;
}

export interface HealthResponse {
  status: string;
  device: string;
  torch_version: string;
  fps: number;
  active_sessions: number;
  model_status: Record<string, string>;
  config_hash: string;
}
