"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
  type NormalizedLandmark,
  type PoseLandmarkerResult,
} from "@mediapipe/tasks-vision";
import { ThemeToggle } from "@/components/theme-toggle";

type InputMode = "webcam" | "video";
type DelegateMode = "GPU" | "CPU";
type ModelStatus = "loading" | "ready" | "error";

type JointAngle = {
  label: string;
  degrees: number | null;
};

const LANDMARK_NAMES = [
  "nose",
  "left_eye_inner",
  "left_eye",
  "left_eye_outer",
  "right_eye_inner",
  "right_eye",
  "right_eye_outer",
  "left_ear",
  "right_ear",
  "mouth_left",
  "mouth_right",
  "left_shoulder",
  "right_shoulder",
  "left_elbow",
  "right_elbow",
  "left_wrist",
  "right_wrist",
  "left_pinky",
  "right_pinky",
  "left_index",
  "right_index",
  "left_thumb",
  "right_thumb",
  "left_hip",
  "right_hip",
  "left_knee",
  "right_knee",
  "left_ankle",
  "right_ankle",
  "left_heel",
  "right_heel",
  "left_foot_index",
  "right_foot_index",
] as const;

function calcAngle(
  a: NormalizedLandmark | undefined,
  b: NormalizedLandmark | undefined,
  c: NormalizedLandmark | undefined,
): number | null {
  if (!a || !b || !c) return null;
  if ((a.visibility ?? 1) < 0.4 || (b.visibility ?? 1) < 0.4 || (c.visibility ?? 1) < 0.4) {
    return null;
  }
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB === 0 || magCB === 0) return null;
  const cosine = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return Math.round((Math.acos(cosine) * 180) / Math.PI);
}

function computeJointAngles(landmarks: NormalizedLandmark[]): JointAngle[] {
  return [
    { label: "Ginocchio SX", degrees: calcAngle(landmarks[23], landmarks[25], landmarks[27]) },
    { label: "Ginocchio DX", degrees: calcAngle(landmarks[24], landmarks[26], landmarks[28]) },
    { label: "Anca SX", degrees: calcAngle(landmarks[11], landmarks[23], landmarks[25]) },
    { label: "Anca DX", degrees: calcAngle(landmarks[12], landmarks[24], landmarks[26]) },
    { label: "Gomito SX", degrees: calcAngle(landmarks[11], landmarks[13], landmarks[15]) },
    { label: "Gomito DX", degrees: calcAngle(landmarks[12], landmarks[14], landmarks[16]) },
    { label: "Spalla SX", degrees: calcAngle(landmarks[23], landmarks[11], landmarks[13]) },
    { label: "Spalla DX", degrees: calcAngle(landmarks[24], landmarks[12], landmarks[14]) },
  ];
}

export function PoseMonitor() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const fpsCounterRef = useRef<{ frames: number; lastTick: number }>({
    frames: 0,
    lastTick: 0,
  });
  const videoObjectUrlRef = useRef<string | null>(null);

  const [modelStatus, setModelStatus] = useState<ModelStatus>("loading");
  const [modelError, setModelError] = useState<string | null>(null);
  const [delegate, setDelegate] = useState<DelegateMode>("GPU");
  const [inputMode, setInputMode] = useState<InputMode>("webcam");
  const [isRunning, setIsRunning] = useState(false);
  const [mirrorWebcam, setMirrorWebcam] = useState(true);
  const [showOverlay, setShowOverlay] = useState(true);
  const [numPoses, setNumPoses] = useState(1);
  const [minDetectionConf, setMinDetectionConf] = useState(0.5);
  const [minPresenceConf, setMinPresenceConf] = useState(0.5);
  const [minTrackingConf, setMinTrackingConf] = useState(0.5);
  const [videoFileName, setVideoFileName] = useState<string | null>(null);

  const [fps, setFps] = useState(0);
  const [inferenceMs, setInferenceMs] = useState(0);
  const [posesDetected, setPosesDetected] = useState(0);
  const [landmarks, setLandmarks] = useState<NormalizedLandmark[]>([]);
  const [angles, setAngles] = useState<JointAngle[]>([]);
  const [sourceError, setSourceError] = useState<string | null>(null);

  const optionsRef = useRef({
    numPoses,
    minDetectionConf,
    minPresenceConf,
    minTrackingConf,
  });
  optionsRef.current = {
    numPoses,
    minDetectionConf,
    minPresenceConf,
    minTrackingConf,
  };

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current && inputMode === "webcam") {
      videoRef.current.srcObject = null;
    }
  }, [inputMode]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Load MediaPipe PoseLandmarker with local WASM + local models/pose_landmarker_full.task
  useEffect(() => {
    let cancelled = false;

    async function initModel() {
      setModelStatus("loading");
      setModelError(null);

      try {
        const vision = await FilesetResolver.forVisionTasks("/api/mediapipe/wasm");
        const opts = optionsRef.current;
        let activeDelegate = delegate;
        let instance: PoseLandmarker;

        try {
          instance = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "/api/models/pose-landmarker",
              delegate: activeDelegate,
            },
            runningMode: "VIDEO",
            numPoses: opts.numPoses,
            minPoseDetectionConfidence: opts.minDetectionConf,
            minPosePresenceConfidence: opts.minPresenceConf,
            minTrackingConfidence: opts.minTrackingConf,
          });
        } catch (gpuError) {
          if (activeDelegate === "GPU") {
            activeDelegate = "CPU";
            instance = await PoseLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: "/api/models/pose-landmarker",
                delegate: "CPU",
              },
              runningMode: "VIDEO",
              numPoses: opts.numPoses,
              minPoseDetectionConfidence: opts.minDetectionConf,
              minPosePresenceConfidence: opts.minPresenceConf,
              minTrackingConfidence: opts.minTrackingConf,
            });
            if (!cancelled) setDelegate("CPU");
          } else {
            throw gpuError;
          }
        }

        if (cancelled) {
          instance.close();
          return;
        }

        landmarkerRef.current?.close();
        landmarkerRef.current = instance;
        setModelStatus("ready");
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Errore durante il caricamento del modello.";
        setModelError(message);
        setModelStatus("error");
      }
    }

    void initModel();

    return () => {
      cancelled = true;
    };
  }, [delegate]);

  // Update thresholds dynamically without recreating the WASM runtime
  useEffect(() => {
    const landmarker = landmarkerRef.current;
    if (!landmarker || modelStatus !== "ready") return;
    void landmarker.setOptions({
      numPoses,
      minPoseDetectionConfidence: minDetectionConf,
      minPosePresenceConfidence: minPresenceConf,
      minTrackingConfidence: minTrackingConf,
    });
  }, [modelStatus, numPoses, minDetectionConf, minPresenceConf, minTrackingConf]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopLoop();
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop();
      }
      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(videoObjectUrlRef.current);
      }
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, [stopLoop]);

  const drawResults = useCallback(
    (result: PoseLandmarkerResult) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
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

      if (!showOverlay || result.landmarks.length === 0) return;

      const drawingUtils = new DrawingUtils(ctx);
      for (const pose of result.landmarks) {
        drawingUtils.drawConnectors(pose, PoseLandmarker.POSE_CONNECTIONS, {
          color: "#3d8dff",
          lineWidth: 3,
        });
        drawingUtils.drawLandmarks(pose, {
          color: "#ffffff",
          fillColor: "#0b5cab",
          lineWidth: 2,
          radius: 4,
        });
      }
    },
    [showOverlay],
  );

  const runDetectionLoop = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !landmarker) return;

    if (video.readyState >= 2 && !video.paused && !video.ended) {
      if (video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const startTime = performance.now();
        const result = landmarker.detectForVideo(video, startTime);
        const elapsed = performance.now() - startTime;

        setInferenceMs(Math.round(elapsed * 10) / 10);
        setPosesDetected(result.landmarks.length);
        const primaryPose = result.landmarks[0] ?? [];
        setLandmarks(primaryPose);
        setAngles(primaryPose.length > 0 ? computeJointAngles(primaryPose) : []);
        drawResults(result);

        const counter = fpsCounterRef.current;
        counter.frames += 1;
        const now = performance.now();
        if (counter.lastTick === 0) {
          counter.lastTick = now;
        } else if (now - counter.lastTick >= 500) {
          setFps(Math.round((counter.frames * 1000) / (now - counter.lastTick)));
          counter.frames = 0;
          counter.lastTick = now;
        }
      }
    }

    rafRef.current = requestAnimationFrame(runDetectionLoop);
  }, [drawResults]);

  const startWebcam = useCallback(async () => {
    setSourceError(null);
    stopLoop();
    stopWebcam();

    if (!navigator.mediaDevices?.getUserMedia) {
      setSourceError("Il browser non supporta getUserMedia per la webcam.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      lastVideoTimeRef.current = -1;
      fpsCounterRef.current = { frames: 0, lastTick: 0 };
      setIsRunning(true);
      rafRef.current = requestAnimationFrame(runDetectionLoop);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Impossibile avviare la webcam.";
      setSourceError(message);
      setIsRunning(false);
    }
  }, [runDetectionLoop, stopLoop, stopWebcam]);

  const handleStop = useCallback(() => {
    stopLoop();
    if (inputMode === "webcam") {
      stopWebcam();
    } else if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsRunning(false);
    setFps(0);
    clearCanvas();
  }, [clearCanvas, inputMode, stopLoop, stopWebcam]);

  const handleModeSwitch = useCallback(
    (nextMode: InputMode) => {
      if (nextMode === inputMode) return;
      stopLoop();
      stopWebcam();
      clearCanvas();
      setIsRunning(false);
      setPosesDetected(0);
      setLandmarks([]);
      setAngles([]);
      setSourceError(null);
      if (videoRef.current) {
        videoRef.current.removeAttribute("src");
        videoRef.current.srcObject = null;
      }
      setInputMode(nextMode);
    },
    [clearCanvas, inputMode, stopLoop, stopWebcam],
  );

  const handleVideoFile = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setSourceError(null);
      stopLoop();
      stopWebcam();
      clearCanvas();

      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(videoObjectUrlRef.current);
      }

      const url = URL.createObjectURL(file);
      videoObjectUrlRef.current = url;
      setVideoFileName(file.name);

      const video = videoRef.current;
      if (!video) return;
      video.srcObject = null;
      video.src = url;
      video.load();
      lastVideoTimeRef.current = -1;
      fpsCounterRef.current = { frames: 0, lastTick: 0 };
    },
    [clearCanvas, stopLoop, stopWebcam],
  );

  const toggleVideoPlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.src) return;
    if (video.paused || video.ended) {
      await video.play();
      setIsRunning(true);
      stopLoop();
      rafRef.current = requestAnimationFrame(runDetectionLoop);
    } else {
      video.pause();
      stopLoop();
      setIsRunning(false);
    }
  }, [runDetectionLoop, stopLoop]);

  const shouldMirror = inputMode === "webcam" && mirrorWebcam;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-[var(--panel)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-lg font-extrabold tracking-tight">
              FIT <span className="text-[var(--accent)]">AI</span>
            </Link>
            <span className="rounded-full border border-[var(--line)] px-2.5 py-0.5 text-xs font-semibold text-[var(--muted)]">
              Monitora · Test PoseLandmarker
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                modelStatus === "ready"
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : modelStatus === "error"
                    ? "bg-red-500/15 text-red-600 dark:text-red-400"
                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              {modelStatus === "ready"
                ? `Modello pronto (${delegate})`
                : modelStatus === "error"
                  ? "Errore modello"
                  : "Caricamento pose_landmarker_full.task..."}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left column: video + canvas + controls */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleModeSwitch("webcam")}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  inputMode === "webcam"
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Webcam
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("video")}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  inputMode === "video"
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                File Video
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {inputMode === "webcam" ? (
                isRunning ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                  >
                    Ferma Webcam
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={modelStatus !== "ready"}
                    onClick={() => void startWebcam()}
                    className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Avvia Webcam
                  </button>
                )
              ) : (
                <>
                  <label className="cursor-pointer rounded-xl border border-[var(--line)] px-3.5 py-2 text-sm font-semibold hover:border-[var(--accent)]">
                    Carica video
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFile}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={modelStatus !== "ready" || !videoFileName}
                    onClick={() => void toggleVideoPlay()}
                    className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {isRunning ? "Pausa" : "Riproduci & Analizza"}
                  </button>
                </>
              )}
            </div>
          </div>

          {(modelError || sourceError) && (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
              {modelError ?? sourceError}
            </div>
          )}

          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-black">
            <video
              ref={videoRef}
              playsInline
              muted={inputMode === "webcam"}
              controls={inputMode === "video" && Boolean(videoFileName)}
              onEnded={() => {
                stopLoop();
                setIsRunning(false);
              }}
              className={`h-full w-full object-contain ${shouldMirror ? "-scale-x-100" : ""}`}
            />
            <canvas
              ref={canvasRef}
              className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${
                shouldMirror ? "-scale-x-100" : ""
              }`}
            />
            {!isRunning && !videoFileName && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-white/75">
                <p className="text-base font-semibold">
                  {inputMode === "webcam"
                    ? "Premi «Avvia Webcam» per testare pose_landmarker_full.task"
                    : "Seleziona un file video per analizzare la postura"}
                </p>
                <p className="text-xs text-white/55">
                  Modello: models/pose_landmarker_full.task · 33 landmark 3D
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricCard label="FPS" value={String(fps)} />
            <MetricCard label="Inferenza" value={`${inferenceMs} ms`} />
            <MetricCard label="Pose rilevate" value={String(posesDetected)} />
            <MetricCard label="Landmark" value={String(landmarks.length)} />
          </div>
        </section>

        {/* Right column: parameters, angles, raw landmarks */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
              Parametri Modello
            </h2>

            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">Delegate</span>
                <div className="flex gap-1.5">
                  {(["GPU", "CPU"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDelegate(mode)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        delegate === mode
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--line)] text-[var(--muted)]"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between">
                <span className="font-medium">Mostra scheletro</span>
                <input
                  type="checkbox"
                  checked={showOverlay}
                  onChange={(e) => setShowOverlay(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              {inputMode === "webcam" && (
                <label className="flex items-center justify-between">
                  <span className="font-medium">Specchia webcam</span>
                  <input
                    type="checkbox"
                    checked={mirrorWebcam}
                    onChange={(e) => setMirrorWebcam(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              )}

              <SliderRow
                label="Max pose"
                value={numPoses}
                min={1}
                max={3}
                step={1}
                onChange={setNumPoses}
              />
              <SliderRow
                label="Min detection conf"
                value={minDetectionConf}
                min={0.1}
                max={0.95}
                step={0.05}
                onChange={setMinDetectionConf}
              />
              <SliderRow
                label="Min presence conf"
                value={minPresenceConf}
                min={0.1}
                max={0.95}
                step={0.05}
                onChange={setMinPresenceConf}
              />
              <SliderRow
                label="Min tracking conf"
                value={minTrackingConf}
                min={0.1}
                max={0.95}
                step={0.05}
                onChange={setMinTrackingConf}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
              Angoli Articolari (Live)
            </h2>
            {angles.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">Nessuna posa rilevata.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {angles.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-[var(--line)] px-3 py-2 text-xs"
                  >
                    <span className="text-[var(--muted)]">{item.label}</span>
                    <span className="font-bold tabular-nums">
                      {item.degrees !== null ? `${item.degrees}°` : "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
              Landmark (33 punti)
            </h2>
            {landmarks.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                Avvia il rilevamento per ispezionare le coordinate normalizzate (x, y, z, visibilità).
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto pr-1 font-mono text-[11px]">
                {landmarks.map((lm, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between border-b border-[var(--line)]/60 py-1"
                  >
                    <span className="truncate text-[var(--muted)]">
                      {idx}. {LANDMARK_NAMES[idx] ?? `lm_${idx}`}
                    </span>
                    <span className="tabular-nums">
                      {lm.x.toFixed(2)}, {lm.y.toFixed(2)} ({Math.round((lm.visibility ?? 0) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-4 py-3">
      <div className="text-xs font-medium text-[var(--muted)]">{label}</div>
      <div className="mt-1 text-xl font-extrabold tabular-nums">{value}</div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--muted)]">{label}</span>
        <span className="font-bold tabular-nums">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
    </label>
  );
}
