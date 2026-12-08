import { useCallback, useEffect, useRef, useState } from "react";
import { api, buildWsUrl } from "../api/client";
import type { FrameResult, ProfileName } from "../types/visionguard";

export interface StreamState {
  connected: boolean;
  streaming: boolean;
  sessionId: string | null;
  error: string | null;
  frameResult: FrameResult | null;
  imageBitmap: ImageBitmap | null;
}

export function useSessionStream() {
  const [state, setState] = useState<StreamState>({
    connected: false,
    streaming: false,
    sessionId: null,
    error: null,
    frameResult: null,
    imageBitmap: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const pendingBitmapRef = useRef<ImageBitmap | null>(null);
  const committedBitmapRef = useRef<ImageBitmap | null>(null);
  const activeSessionRef = useRef<string | null>(null);

  const cleanupSocket = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pendingBitmapRef.current) {
      pendingBitmapRef.current.close();
      pendingBitmapRef.current = null;
    }
  }, []);

  const stop = useCallback(async () => {
    const sid = activeSessionRef.current;
    cleanupSocket();
    activeSessionRef.current = null;
    setState((prev) => ({
      ...prev,
      connected: false,
      streaming: false,
      sessionId: null,
    }));
    if (sid) {
      try {
        await api.stopSession(sid);
      } catch {
        // Ignore stop errors if already closed
      }
    }
  }, [cleanupSocket]);

  const start = useCallback(
    async (opts: {
      source: "file" | "webcam";
      path?: string;
      index?: number;
      profile: ProfileName;
      loop?: boolean;
      playback_speed?: number;
    }) => {
      await stop();
      setState((prev) => ({ ...prev, error: null, streaming: true }));
      try {
        const session = await api.createSession(opts);
        await api.startSession(session.session_id);
        activeSessionRef.current = session.session_id;

        const ws = new WebSocket(buildWsUrl(session.session_id));
        ws.binaryType = "blob";
        wsRef.current = ws;

        ws.onopen = () => {
          setState((prev) => ({
            ...prev,
            connected: true,
            streaming: true,
            sessionId: session.session_id,
            error: null,
          }));
        };

        ws.onmessage = async (event) => {
          if (event.data instanceof Blob) {
            try {
              const bmp = await createImageBitmap(event.data);
              if (pendingBitmapRef.current) {
                pendingBitmapRef.current.close();
              }
              pendingBitmapRef.current = bmp;
            } catch {
              // Ignore decode glitch on single frame
            }
            return;
          }
          if (typeof event.data === "string") {
            try {
              const parsed = JSON.parse(event.data) as FrameResult & { error?: string };
              if (parsed.error) {
                setState((prev) => ({ ...prev, error: parsed.error ?? "Stream error" }));
                return;
              }
              const bmp = pendingBitmapRef.current;
              pendingBitmapRef.current = null;
              setState((prev) => ({
                ...prev,
                frameResult: parsed,
                imageBitmap: bmp ?? prev.imageBitmap,
              }));
            } catch {
              // Ignore malformed text frame
            }
          }
        };

        ws.onerror = () => {
          setState((prev) => ({
            ...prev,
            error: "WebSocket stream error",
            connected: false,
            streaming: false,
          }));
        };

        ws.onclose = () => {
          setState((prev) => ({
            ...prev,
            connected: false,
            streaming: false,
          }));
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to start session";
        setState((prev) => ({
          ...prev,
          error: message,
          connected: false,
          streaming: false,
        }));
      }
    },
    [stop]
  );

  useEffect(() => {
    const prev = committedBitmapRef.current;
    if (prev && prev !== state.imageBitmap) {
      try {
        prev.close();
      } catch {
        // Already closed
      }
    }
    committedBitmapRef.current = state.imageBitmap;
  }, [state.imageBitmap]);

  useEffect(() => {
    return () => {
      cleanupSocket();
      if (committedBitmapRef.current) {
        try {
          committedBitmapRef.current.close();
        } catch {
          // Already closed
        }
        committedBitmapRef.current = null;
      }
    };
  }, [cleanupSocket]);

  return { ...state, start, stop };
}
