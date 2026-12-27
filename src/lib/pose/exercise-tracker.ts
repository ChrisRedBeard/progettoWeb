import type { MovementError, MovementErrorCode } from "@/lib/integrations/movement";
import { movementErrorSeverity } from "@/lib/integrations/movement";
import {
  POSE_LANDMARK,
  calculateAngle,
  calculateVerticalTilt,
  hasMinimumVisibility,
  pickBestSide,
  smoothAngle,
  type PosePoint,
} from "@/lib/pose/geometry";

export type SupportedExercise = "squat" | "pushup" | "plank" | "generic";

export type PostureStatus = "good" | "warning" | "neutral";

export type TrackerTelemetry = {
  exercise: SupportedExercise;
  phaseLabel: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  posture: PostureStatus;
  trackingOk: boolean;
  timerActive?: boolean;
};

export type TrackerFrameOutput = {
  telemetry: TrackerTelemetry;
  repCount?: number;
  formScore?: number;
  error?: MovementError;
  trackingLost?: boolean;
  trackingRecovered?: boolean;
};

export interface ExerciseTracker {
  readonly exercise: SupportedExercise;
  process(landmarks: PosePoint[] | null, timestampMs: number): TrackerFrameOutput;
  reset(): void;
}

export function normalizeExerciseKey(exerciseKey: string | null | undefined): SupportedExercise {
  const key = (exerciseKey ?? "").trim().toLowerCase();
  if (key.includes("squat")) return "squat";
  if (key.includes("push") || key.includes("piegament")) return "pushup";
  if (key.includes("plank")) return "plank";
  return "generic";
}

const TRACKING_LOST_FRAMES = 15;

export function createExerciseTracker(exerciseKey: string | null | undefined): ExerciseTracker {
  const kind = normalizeExerciseKey(exerciseKey);
  if (kind === "squat") return new SquatTracker();
  if (kind === "pushup") return new PushupTracker();
  if (kind === "plank") return new PlankTracker();
  return new GenericTracker();
}

function makeError(code: MovementErrorCode, repNumber: number): MovementError {
  return {
    code,
    severity: movementErrorSeverity[code],
    repNumber: Math.max(1, repNumber),
  };
}

class TrackingGate {
  private missingFrames = 0;
  private lost = false;

  update(visible: boolean): { ok: boolean; lostNow: boolean; recoveredNow: boolean } {
    if (visible) {
      this.missingFrames = 0;
      if (this.lost) {
        this.lost = false;
        return { ok: true, lostNow: false, recoveredNow: true };
      }
      return { ok: true, lostNow: false, recoveredNow: false };
    }

    this.missingFrames += 1;
    if (!this.lost && this.missingFrames >= TRACKING_LOST_FRAMES) {
      this.lost = true;
      return { ok: false, lostNow: true, recoveredNow: false };
    }
    return { ok: false, lostNow: false, recoveredNow: false };
  }

  isLost() {
    return this.lost;
  }

  reset() {
    this.missingFrames = 0;
    this.lost = false;
  }
}

class ErrorCooldown {
  private lastAt = new Map<MovementErrorCode, number>();

  canEmit(code: MovementErrorCode, nowMs: number, cooldownMs = 3000): boolean {
    const prev = this.lastAt.get(code);
    if (prev !== undefined && nowMs - prev < cooldownMs) return false;
    this.lastAt.set(code, nowMs);
    return true;
  }

  reset() {
    this.lastAt.clear();
  }
}

/**
 * Squat (ripresa laterale o 45°):
 * - Angolo ginocchio (anca-ginocchio-caviglia): >=155° in piedi, <=105° al parallelo.
 * - Inclinazione busto (spalla-anca rispetto alla verticale): avviso se >48°.
 * - Valgismo ginocchia (quando entrambi i lati sono visibili frontalmente/45°): avviso knees_in.
 */
class SquatTracker implements ExerciseTracker {
  readonly exercise = "squat" as const;
  private gate = new TrackingGate();
  private cooldown = new ErrorCooldown();
  private phase: "up" | "descending" | "bottom" = "up";
  private reps = 0;
  private smoothedKnee: number | null = null;
  private smoothedTilt: number | null = null;
  private minKneeInRep = 180;
  private maxTiltInRep = 0;
  private repStartMs = 0;
  private kneesInWarning = false;

  reset() {
    this.gate.reset();
    this.cooldown.reset();
    this.phase = "up";
    this.reps = 0;
    this.smoothedKnee = null;
    this.smoothedTilt = null;
    this.minKneeInRep = 180;
    this.maxTiltInRep = 0;
    this.repStartMs = 0;
    this.kneesInWarning = false;
  }

  process(landmarks: PosePoint[] | null, timestampMs: number): TrackerFrameOutput {
    const picked = landmarks
      ? pickBestSide(
          landmarks,
          [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
          [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
        )
      : null;

    const gate = this.gate.update(picked !== null);
    if (!picked) {
      return {
        telemetry: {
          exercise: "squat",
          phaseLabel: this.gate.isLost() ? "Fuori inquadratura" : "Inquadrati di profilo o a 45°",
          primaryMetricLabel: "Ginocchio",
          primaryMetricValue: "—",
          posture: "neutral",
          trackingOk: !this.gate.isLost(),
        },
        trackingLost: gate.lostNow || undefined,
      };
    }

    const [shoulder, hip, knee, ankle] = picked.points as [PosePoint, PosePoint, PosePoint, PosePoint];
    const rawKnee = calculateAngle(hip, knee, ankle);
    const rawTilt = calculateVerticalTilt(shoulder, hip);
    const smoothedKnee = smoothAngle(this.smoothedKnee, rawKnee, 0.5);
    const smoothedTilt = smoothAngle(this.smoothedTilt, rawTilt, 0.5);
    this.smoothedKnee = smoothedKnee;
    this.smoothedTilt = smoothedTilt;
    const kneeAngle = Math.round(smoothedKnee);
    const torsoTilt = Math.round(smoothedTilt);

    let emittedError: MovementError | undefined;
    let repCount: number | undefined;
    let formScore: number | undefined;
    let posture: PostureStatus = "good";

    // Controllo valgismo se entrambi gli arti inferiori sono visibili (ripresa a 45°/frontale)
    if (landmarks && kneeAngle < 135) {
      const lKnee = landmarks[POSE_LANDMARK.LEFT_KNEE];
      const rKnee = landmarks[POSE_LANDMARK.RIGHT_KNEE];
      const lAnkle = landmarks[POSE_LANDMARK.LEFT_ANKLE];
      const rAnkle = landmarks[POSE_LANDMARK.RIGHT_ANKLE];
      if (hasMinimumVisibility([lKnee, rKnee, lAnkle, rAnkle], 0.5)) {
        const ankleDist = Math.abs(lAnkle!.x - rAnkle!.x);
        const kneeDist = Math.abs(lKnee!.x - rKnee!.x);
        if (ankleDist > 0.08 && kneeDist < ankleDist * 0.72) {
          this.kneesInWarning = true;
          posture = "warning";
          if (!emittedError && this.cooldown.canEmit("knees_in", timestampMs, 3500)) {
            emittedError = makeError("knees_in", this.reps + 1);
          }
        } else {
          this.kneesInWarning = false;
        }
      }
    } else {
      this.kneesInWarning = false;
    }

    if (torsoTilt > 48) {
      posture = "warning";
      if (!emittedError && this.phase !== "up" && this.cooldown.canEmit("back_rounded", timestampMs, 3500)) {
        emittedError = makeError("back_rounded", this.reps + 1);
      }
    }

    if (this.phase === "up") {
      if (kneeAngle < 148) {
        this.phase = "descending";
        this.repStartMs = timestampMs;
        this.minKneeInRep = kneeAngle;
        this.maxTiltInRep = torsoTilt;
      }
    } else {
      this.minKneeInRep = Math.min(this.minKneeInRep, kneeAngle);
      this.maxTiltInRep = Math.max(this.maxTiltInRep, torsoTilt);

      if (kneeAngle <= 105) {
        this.phase = "bottom";
      }

      if (kneeAngle >= 155) {
        const durationMs = timestampMs - this.repStartMs;
        if (this.phase === "bottom") {
          this.reps += 1;
          repCount = this.reps;

          let score = 100;
          if (this.maxTiltInRep > 42) score -= Math.min(25, Math.round((this.maxTiltInRep - 42) * 1.4));
          if (this.kneesInWarning) score -= 12;
          if (durationMs < 900) {
            score -= 10;
            if (!emittedError && this.cooldown.canEmit("tempo_too_fast", timestampMs, 3000)) {
              emittedError = makeError("tempo_too_fast", this.reps);
            }
          }
          formScore = Math.max(55, Math.min(100, score));
        } else if (this.minKneeInRep < 135 && durationMs > 250) {
          posture = "warning";
          if (!emittedError && this.cooldown.canEmit("depth_insufficient", timestampMs, 2500)) {
            emittedError = makeError("depth_insufficient", this.reps + 1);
          }
        }
        this.phase = "up";
        this.minKneeInRep = 180;
        this.maxTiltInRep = 0;
      }
    }

    const phaseLabel =
      this.phase === "up"
        ? "In piedi"
        : this.phase === "bottom"
          ? "Parallelo raggiunto"
          : "In movimento";

    return {
      telemetry: {
        exercise: "squat",
        phaseLabel,
        primaryMetricLabel: "Ginocchio",
        primaryMetricValue: `${kneeAngle}°`,
        posture,
        trackingOk: true,
      },
      repCount,
      formScore,
      error: emittedError,
      trackingRecovered: gate.recoveredNow || undefined,
    };
  }
}

/**
 * Push-up (ripresa laterale a terra):
 * - Selezione automatica del lato visibile (gestione auto-occlusione).
 * - Angolo gomito (spalla-gomito-polso): >=155° braccia tese, <=105° in basso.
 * - Allineamento core (spalla-anca-caviglia): >=158° per evitare cedimento lombare.
 */
class PushupTracker implements ExerciseTracker {
  readonly exercise = "pushup" as const;
  private gate = new TrackingGate();
  private cooldown = new ErrorCooldown();
  private phase: "up" | "descending" | "bottom" = "up";
  private reps = 0;
  private smoothedElbow: number | null = null;
  private smoothedBodyLine: number | null = null;
  private minElbowInRep = 180;
  private minBodyLineInRep = 180;
  private repStartMs = 0;

  reset() {
    this.gate.reset();
    this.cooldown.reset();
    this.phase = "up";
    this.reps = 0;
    this.smoothedElbow = null;
    this.smoothedBodyLine = null;
    this.minElbowInRep = 180;
    this.minBodyLineInRep = 180;
    this.repStartMs = 0;
  }

  process(landmarks: PosePoint[] | null, timestampMs: number): TrackerFrameOutput {
    const picked = landmarks
      ? pickBestSide(
          landmarks,
          [
            POSE_LANDMARK.LEFT_SHOULDER,
            POSE_LANDMARK.LEFT_ELBOW,
            POSE_LANDMARK.LEFT_WRIST,
            POSE_LANDMARK.LEFT_HIP,
            POSE_LANDMARK.LEFT_ANKLE,
          ],
          [
            POSE_LANDMARK.RIGHT_SHOULDER,
            POSE_LANDMARK.RIGHT_ELBOW,
            POSE_LANDMARK.RIGHT_WRIST,
            POSE_LANDMARK.RIGHT_HIP,
            POSE_LANDMARK.RIGHT_ANKLE,
          ],
        )
      : null;

    const gate = this.gate.update(picked !== null);
    if (!picked) {
      return {
        telemetry: {
          exercise: "pushup",
          phaseLabel: this.gate.isLost() ? "Fuori inquadratura" : "Mettiti di profilo a terra",
          primaryMetricLabel: "Gomito",
          primaryMetricValue: "—",
          posture: "neutral",
          trackingOk: !this.gate.isLost(),
        },
        trackingLost: gate.lostNow || undefined,
      };
    }

    const [shoulder, elbow, wrist, hip, ankle] = picked.points as [
      PosePoint,
      PosePoint,
      PosePoint,
      PosePoint,
      PosePoint,
    ];
    const bodyTilt = calculateVerticalTilt(shoulder, ankle);
    const horizontal = bodyTilt >= 45;

    const rawElbow = calculateAngle(shoulder, elbow, wrist);
    const rawBodyLine = calculateAngle(shoulder, hip, ankle);
    const smoothedElbow = smoothAngle(this.smoothedElbow, rawElbow, 0.5);
    const smoothedBodyLine = smoothAngle(this.smoothedBodyLine, rawBodyLine, 0.5);
    this.smoothedElbow = smoothedElbow;
    this.smoothedBodyLine = smoothedBodyLine;
    const elbowAngle = Math.round(smoothedElbow);
    const bodyLine = Math.round(smoothedBodyLine);

    if (!horizontal) {
      return {
        telemetry: {
          exercise: "pushup",
          phaseLabel: "Posizionati in orizzontale",
          primaryMetricLabel: "Gomito",
          primaryMetricValue: `${elbowAngle}°`,
          posture: "neutral",
          trackingOk: true,
        },
        trackingRecovered: gate.recoveredNow || undefined,
      };
    }

    let emittedError: MovementError | undefined;
    let repCount: number | undefined;
    let formScore: number | undefined;
    let posture: PostureStatus = "good";

    if (bodyLine < 156) {
      posture = "warning";
      if (this.cooldown.canEmit("back_rounded", timestampMs, 3500)) {
        emittedError = makeError("back_rounded", this.reps + 1);
      }
    }

    if (this.phase === "up") {
      if (elbowAngle < 148) {
        this.phase = "descending";
        this.repStartMs = timestampMs;
        this.minElbowInRep = elbowAngle;
        this.minBodyLineInRep = bodyLine;
      }
    } else {
      this.minElbowInRep = Math.min(this.minElbowInRep, elbowAngle);
      this.minBodyLineInRep = Math.min(this.minBodyLineInRep, bodyLine);

      if (elbowAngle <= 105) {
        this.phase = "bottom";
      }

      if (elbowAngle >= 155) {
        const durationMs = timestampMs - this.repStartMs;
        if (this.phase === "bottom") {
          this.reps += 1;
          repCount = this.reps;

          let score = 100;
          if (this.minBodyLineInRep < 165) {
            score -= Math.min(25, Math.round((165 - this.minBodyLineInRep) * 1.4));
          }
          if (durationMs < 750) {
            score -= 10;
            if (!emittedError && this.cooldown.canEmit("tempo_too_fast", timestampMs, 3000)) {
              emittedError = makeError("tempo_too_fast", this.reps);
            }
          }
          formScore = Math.max(55, Math.min(100, score));
        } else if (this.minElbowInRep < 135 && durationMs > 250) {
          posture = "warning";
          if (!emittedError && this.cooldown.canEmit("depth_insufficient", timestampMs, 2500)) {
            emittedError = makeError("depth_insufficient", this.reps + 1);
          }
        }
        this.phase = "up";
        this.minElbowInRep = 180;
        this.minBodyLineInRep = 180;
      }
    }

    const phaseLabel =
      this.phase === "up"
        ? "Braccia tese"
        : this.phase === "bottom"
          ? "Punto basso"
          : "Piegamento";

    return {
      telemetry: {
        exercise: "pushup",
        phaseLabel,
        primaryMetricLabel: "Gomito",
        primaryMetricValue: `${elbowAngle}°`,
        posture,
        trackingOk: true,
      },
      repCount,
      formScore,
      error: emittedError,
      trackingRecovered: gate.recoveredNow || undefined,
    };
  }
}

/**
 * Plank (isometrico a tempo, ripresa laterale a terra):
 * - Selezione automatica del lato visibile tramite visibility score.
 * - Asse spalla-anca-caviglia prossimo a 180° (tolleranza >= 165°, ideale 170°–180°).
 * - Avambraccio perpendicolare al suolo (spalla-gomito-polso intorno a 90°, tolleranza 60°–125°)
 *   oppure plank a braccia tese (>=155°).
 * - Timer condizionale: accumula secondi solo quando i parametri posturali sono validi.
 */
class PlankTracker implements ExerciseTracker {
  readonly exercise = "plank" as const;
  private gate = new TrackingGate();
  private cooldown = new ErrorCooldown();
  private smoothedBodyLine: number | null = null;
  private smoothedElbow: number | null = null;
  private lastTickMs: number | null = null;
  private activeMs = 0;
  private reportedSeconds = 0;
  private misalignedSinceMs: number | null = null;

  reset() {
    this.gate.reset();
    this.cooldown.reset();
    this.smoothedBodyLine = null;
    this.smoothedElbow = null;
    this.lastTickMs = null;
    this.activeMs = 0;
    this.reportedSeconds = 0;
    this.misalignedSinceMs = null;
  }

  process(landmarks: PosePoint[] | null, timestampMs: number): TrackerFrameOutput {
    const picked = landmarks
      ? pickBestSide(
          landmarks,
          [
            POSE_LANDMARK.LEFT_SHOULDER,
            POSE_LANDMARK.LEFT_ELBOW,
            POSE_LANDMARK.LEFT_WRIST,
            POSE_LANDMARK.LEFT_HIP,
            POSE_LANDMARK.LEFT_ANKLE,
          ],
          [
            POSE_LANDMARK.RIGHT_SHOULDER,
            POSE_LANDMARK.RIGHT_ELBOW,
            POSE_LANDMARK.RIGHT_WRIST,
            POSE_LANDMARK.RIGHT_HIP,
            POSE_LANDMARK.RIGHT_ANKLE,
          ],
        )
      : null;

    const gate = this.gate.update(picked !== null);
    if (!picked) {
      this.lastTickMs = null;
      this.misalignedSinceMs = null;
      return {
        telemetry: {
          exercise: "plank",
          phaseLabel: this.gate.isLost() ? "Fuori inquadratura" : "Mettiti in plank di profilo",
          primaryMetricLabel: "Asse core",
          primaryMetricValue: "—",
          posture: "neutral",
          trackingOk: !this.gate.isLost(),
          timerActive: false,
        },
        trackingLost: gate.lostNow || undefined,
      };
    }

    const [shoulder, elbow, wrist, hip, ankle] = picked.points as [
      PosePoint,
      PosePoint,
      PosePoint,
      PosePoint,
      PosePoint,
    ];
    const bodyTilt = calculateVerticalTilt(shoulder, ankle);
    const horizontal = bodyTilt >= 50;

    const rawBodyLine = calculateAngle(shoulder, hip, ankle);
    const rawElbow = calculateAngle(shoulder, elbow, wrist);
    const smoothedBodyLine = smoothAngle(this.smoothedBodyLine, rawBodyLine, 0.5);
    const smoothedElbow = smoothAngle(this.smoothedElbow, rawElbow, 0.5);
    this.smoothedBodyLine = smoothedBodyLine;
    this.smoothedElbow = smoothedElbow;
    const bodyLine = Math.round(smoothedBodyLine);
    const elbowAngle = Math.round(smoothedElbow);

    const coreAligned = bodyLine >= 165;
    const armSupported = (elbowAngle >= 60 && elbowAngle <= 125) || elbowAngle >= 155;
    const aligned = horizontal && coreAligned && armSupported;

    let emittedError: MovementError | undefined;
    let repCount: number | undefined;
    let formScore: number | undefined;

    if (aligned) {
      this.misalignedSinceMs = null;
      if (this.lastTickMs !== null) {
        const delta = Math.max(0, Math.min(250, timestampMs - this.lastTickMs));
        this.activeMs += delta;
      }
      this.lastTickMs = timestampMs;

      const wholeSeconds = Math.floor(this.activeMs / 1000);
      if (wholeSeconds > this.reportedSeconds) {
        this.reportedSeconds = wholeSeconds;
        repCount = wholeSeconds;
        const deviation = Math.max(0, 180 - bodyLine);
        formScore = Math.max(70, Math.min(100, Math.round(100 - deviation * 1.5)));
      }
    } else {
      this.lastTickMs = timestampMs;
      if (horizontal && !coreAligned) {
        if (this.misalignedSinceMs === null) {
          this.misalignedSinceMs = timestampMs;
        } else if (
          timestampMs - this.misalignedSinceMs >= 600 &&
          this.cooldown.canEmit("back_rounded", timestampMs, 3500)
        ) {
          emittedError = makeError("back_rounded", this.reportedSeconds + 1);
        }
      } else {
        this.misalignedSinceMs = null;
      }
    }

    const phaseLabel = !horizontal
      ? "Posizionati a terra"
      : aligned
        ? "Tenuta valida · Timer attivo"
        : "Correggi l'allineamento · Pausa";

    return {
      telemetry: {
        exercise: "plank",
        phaseLabel,
        primaryMetricLabel: "Asse core",
        primaryMetricValue: `${bodyLine}°`,
        posture: !horizontal ? "neutral" : aligned ? "good" : "warning",
        trackingOk: true,
        timerActive: aligned,
      },
      repCount,
      formScore,
      error: emittedError,
      trackingRecovered: gate.recoveredNow || undefined,
    };
  }
}

class GenericTracker implements ExerciseTracker {
  readonly exercise = "generic" as const;
  private gate = new TrackingGate();

  reset() {
    this.gate.reset();
  }

  process(landmarks: PosePoint[] | null): TrackerFrameOutput {
    const visible = Boolean(landmarks && landmarks.length > 0);
    const gate = this.gate.update(visible);
    return {
      telemetry: {
        exercise: "generic",
        phaseLabel: visible ? "Scheletro rilevato" : "Inquadra tutto il corpo",
        primaryMetricLabel: "Tracking",
        primaryMetricValue: visible ? "OK" : "—",
        posture: visible ? "good" : "neutral",
        trackingOk: !this.gate.isLost(),
      },
      trackingLost: gate.lostNow || undefined,
      trackingRecovered: gate.recoveredNow || undefined,
    };
  }
}
