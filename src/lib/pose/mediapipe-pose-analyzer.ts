"use client";

import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import { IntegrationError } from "@/lib/integrations/errors";
import { createListeners } from "@/lib/integrations/listeners";
import { createStatus } from "@/lib/integrations/status";
import type { PoseAnalyzer, PoseCallbacks } from "@/lib/integrations/types";
import {
  createExerciseTracker,
  type ExerciseTracker,
  type PostureStatus,
  type TrackerTelemetry,
} from "@/lib/pose/exercise-tracker";

let cachedLandmarkerPromise: Promise<PoseLandmarker> | null = null;
let lastInferTimestampMs = 0;

function loadPoseLandmarker(): Promise<PoseLandmarker> {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks("/api/mediapipe/wasm");
      const baseOptions = { modelAssetPath: "/api/models/pose-landmarker" };
      const shared = {
        runningMode: "VIDEO" as const,
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      };
      try {
        return await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { ...baseOptions, delegate: "GPU" },
          ...shared,
        });
      } catch {
        return await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { ...baseOptions, delegate: "CPU" },
          ...shared,
        });
      }
    })().catch((error) => {
      cachedLandmarkerPromise = null;
      throw error;
    });
  }
  return cachedLandmarkerPromise;
}

function skeletonColors(posture: PostureStatus) {
  if (posture === "good") return { line: "#22c55e", point: "#16a34a" };
  if (posture === "warning") return { line: "#f59e0b", point: "#dc2626" };
  return { line: "#3d8dff", point: "#0b5cab" };
}

function drawSkeleton(
  canvas: HTMLCanvasElement | null,
  video: HTMLVideoElement | null,
  landmarks: NormalizedLandmark[] | undefined,
  posture: PostureStatus,
) {
  if (!canvas || !video) return;
  const width = video.videoWidth || 640;
  const height = video.videoHeight || 480;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);

  if (!landmarks || landmarks.length === 0) return;

  const colors = skeletonColors(posture);
  const drawingUtils = new DrawingUtils(ctx);
  drawingUtils.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, {
    color: colors.line,
    lineWidth: 4,
  });
  drawingUtils.drawLandmarks(landmarks, {
    color: "#ffffff",
    fillColor: colors.point,
    lineWidth: 2,
    radius: 4.5,
  });
}

export type MediaPipePoseAnalyzer = PoseAnalyzer & {
  preload(): Promise<void>;
  attachCanvas(canvas: HTMLCanvasElement | null): void;
  onTelemetry(listener: (telemetry: TrackerTelemetry) => void): () => void;
  onModelReadyChange(listener: (ready: boolean) => void): () => void;
  startPreview(video: HTMLVideoElement | null, exerciseKey: string): void;
};

export function createMediaPipePoseAnalyzer(): MediaPipePoseAnalyzer {
  const machine = createStatus();
  const telemetryListeners = createListeners<[TrackerTelemetry]>();
  const readyListeners = createListeners<[boolean]>();

  let canvas: HTMLCanvasElement | null = null;
  let videoEl: HTMLVideoElement | null = null;
  let tracker: ExerciseTracker | null = null;
  let callbacks: PoseCallbacks | null = null;
  let rafId: number | null = null;
  let lastVideoTime = -1;
  let previewOnly = false;
  let runToken = 0;

  function clearCanvas() {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  async function beginLoop(
    video: HTMLVideoElement,
    exerciseKey: string,
    nextCallbacks: PoseCallbacks | null,
    isPreview: boolean,
  ) {
    const token = ++runToken;
    stopLoop();
    videoEl = video;
    callbacks = nextCallbacks;
    previewOnly = isPreview;
    tracker = createExerciseTracker(exerciseKey);
    lastVideoTime = -1;

    try {
      const landmarker = await loadPoseLandmarker();
      if (token !== runToken) return;
      readyListeners.emit(true);

      const tick = () => {
        if (token !== runToken || !videoEl || !tracker) return;

        if (videoEl.readyState >= 2 && !videoEl.paused && !videoEl.ended) {
          if (videoEl.currentTime !== lastVideoTime) {
            lastVideoTime = videoEl.currentTime;
            const now = Math.max(performance.now(), lastInferTimestampMs + 1);
            lastInferTimestampMs = now;

            const result = landmarker.detectForVideo(videoEl, now);
            const primary = result.landmarks[0];
            const output = tracker.process(primary ?? null, now);

            drawSkeleton(canvas, videoEl, primary, output.telemetry.posture);
            telemetryListeners.emit(output.telemetry);

            if (!previewOnly && callbacks) {
              if (output.trackingLost) callbacks.onTrackingLost();
              if (output.trackingRecovered) callbacks.onTrackingRecovered();
              if (output.repCount !== undefined) callbacks.onRep(output.repCount);
              if (output.formScore !== undefined) callbacks.onFormScore(output.formScore);
              if (output.error) callbacks.onError(output.error);
            }
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    } catch {
      if (token !== runToken) return;
      readyListeners.emit(false);
      machine.set(
        "error",
        new IntegrationError("CAMERA_UNAVAILABLE", "Impossibile inizializzare il modello di analisi."),
      );
    }
  }

  return {
    get status() {
      return machine.status;
    },
    get lastError() {
      return machine.lastError;
    },
    onStatusChange: machine.onStatusChange,
    attachCanvas(nextCanvas) {
      canvas = nextCanvas;
    },
    onTelemetry(listener) {
      return telemetryListeners.add(listener);
    },
    onModelReadyChange(listener) {
      return readyListeners.add(listener);
    },
    async preload() {
      await loadPoseLandmarker();
      readyListeners.emit(true);
    },
    startPreview(video, exerciseKey) {
      if (!video) return;
      void beginLoop(video, exerciseKey, null, true);
    },
    start(video, exerciseKey, next) {
      if (machine.status === "running") {
        throw new IntegrationError("INVALID_STATE", "L'analisi è già avviata.");
      }
      machine.set("starting");
      if (!exerciseKey.trim()) {
        const err = new IntegrationError("INVALID_STATE", "Manca la chiave dell'esercizio.");
        machine.set("error", err);
        throw err;
      }
      if (!video) {
        const err = new IntegrationError("CAMERA_UNAVAILABLE", "Manca il video della camera.");
        machine.set("error", err);
        throw err;
      }
      machine.set("running");
      void beginLoop(video, exerciseKey, next, false);
    },
    stop() {
      runToken += 1;
      stopLoop();
      clearCanvas();
      videoEl = null;
      callbacks = null;
      tracker = null;
      previewOnly = false;
      if (machine.status !== "idle") machine.set("idle");
    },
  };
}
