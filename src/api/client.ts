import type {
  AppConfig,
  HealthResponse,
  ProfileName,
  SessionInfo,
} from "../types/visionguard";

const API_BASE = "/api";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${detail}`);
  }
  return (await res.json()) as T;
}

export const api = {
  getHealth: () => requestJson<HealthResponse>("/health"),
  getSamples: () => requestJson<{ samples: string[] }>("/samples"),
  getConfig: () => requestJson<AppConfig>("/config"),
  updateConfig: (patch: Partial<AppConfig>) =>
    requestJson<AppConfig>("/config", {
      method: "PUT",
      body: JSON.stringify(patch),
    }),
  createSession: (payload: {
    source: "file" | "webcam";
    path?: string;
    index?: number;
    profile: ProfileName;
    loop?: boolean;
    playback_speed?: number;
  }) =>
    requestJson<SessionInfo>("/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  startSession: (sessionId: string) =>
    requestJson<SessionInfo>(`/sessions/${sessionId}/start`, { method: "POST" }),
  stopSession: (sessionId: string) =>
    requestJson<SessionInfo>(`/sessions/${sessionId}/stop`, { method: "POST" }),
  getReports: () =>
    requestJson<{ reports: Array<Record<string, string>> }>("/reports"),
  getReport: (id: string) => requestJson<Record<string, unknown>>(`/reports/${id}`),
};

export function buildWsUrl(sessionId: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws/sessions/${sessionId}`;
}
