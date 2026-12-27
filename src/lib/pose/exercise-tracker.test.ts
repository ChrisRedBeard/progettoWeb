import { describe, expect, it } from "vitest";
import { createExerciseTracker } from "@/lib/pose/exercise-tracker";
import { POSE_LANDMARK, type PosePoint } from "@/lib/pose/geometry";

function blankLandmarks(): PosePoint[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
}

function makeSquatPose(kneeAngleDeg: number, torsoLeanForward = false): PosePoint[] {
  const lm = blankLandmarks();
  // Hip at (0.5, 0.5), Ankle at (0.5, 0.9), Thigh & Shin length = 0.2
  // When knee is at (0.5 + dx, 0.7), smaller dx => ~180 deg, larger dx => ~90 deg.
  const hip: PosePoint = { x: 0.5, y: 0.5, visibility: 0.95 };
  const ankle: PosePoint = { x: 0.5, y: 0.9, visibility: 0.95 };
  // Angle at knee between hip-knee and ankle-knee:
  // If knee = (0.5 + d, 0.7), halfAngle = atan2(0.2, d), total kneeAngle = 2 * halfAngle.
  const halfRad = ((kneeAngleDeg / 2) * Math.PI) / 180;
  const d = Math.abs(Math.tan(halfRad)) < 1e-3 ? 0 : 0.2 / Math.tan(halfRad);
  const knee: PosePoint = { x: 0.5 + d, y: 0.7, visibility: 0.95 };
  const shoulder: PosePoint = torsoLeanForward
    ? { x: 0.75, y: 0.32, visibility: 0.95 }
    : { x: 0.52, y: 0.2, visibility: 0.95 };

  lm[POSE_LANDMARK.LEFT_SHOULDER] = shoulder;
  lm[POSE_LANDMARK.LEFT_HIP] = hip;
  lm[POSE_LANDMARK.LEFT_KNEE] = knee;
  lm[POSE_LANDMARK.LEFT_ANKLE] = ankle;
  return lm;
}

function makeHorizontalPose(elbowAngleDeg: number, hipSag = false): PosePoint[] {
  const lm = blankLandmarks();
  // Horizontal body facing left: shoulder (0.3, 0.6), hip (0.55, 0.6 or 0.75 if sag), ankle (0.8, 0.6)
  const shoulder: PosePoint = { x: 0.3, y: 0.6, visibility: 0.95 };
  const hip: PosePoint = hipSag
    ? { x: 0.55, y: 0.78, visibility: 0.95 }
    : { x: 0.55, y: 0.6, visibility: 0.95 };
  const ankle: PosePoint = { x: 0.8, y: 0.6, visibility: 0.95 };
  // Elbow at (0.3 + d, 0.7), Wrist at (0.3, 0.8) => symmetry around y=0.7
  const halfRad = ((elbowAngleDeg / 2) * Math.PI) / 180;
  const d = Math.abs(Math.tan(halfRad)) < 1e-3 ? 0 : 0.1 / Math.tan(halfRad);
  const elbow: PosePoint = { x: 0.3 + d, y: 0.7, visibility: 0.95 };
  const wrist: PosePoint = { x: 0.3, y: 0.8, visibility: 0.95 };

  lm[POSE_LANDMARK.RIGHT_SHOULDER] = shoulder;
  lm[POSE_LANDMARK.RIGHT_ELBOW] = elbow;
  lm[POSE_LANDMARK.RIGHT_WRIST] = wrist;
  lm[POSE_LANDMARK.RIGHT_HIP] = hip;
  lm[POSE_LANDMARK.RIGHT_ANKLE] = ankle;
  return lm;
}

describe("SquatTracker", () => {
  it("counts a full repetition after reaching parallel and returning upright", () => {
    const tracker = createExerciseTracker("squat");
    const reps: number[] = [];
    const scores: number[] = [];

    const sequence = [175, 172, 140, 120, 95, 92, 95, 125, 155, 170, 175];
    sequence.forEach((angle, idx) => {
      const out = tracker.process(makeSquatPose(angle), idx * 150);
      if (out.repCount !== undefined) reps.push(out.repCount);
      if (out.formScore !== undefined) scores.push(out.formScore);
    });

    expect(reps).toEqual([1]);
    expect(scores).toHaveLength(1);
    expect(scores[0]).toBeGreaterThanOrEqual(80);
  });

  it("emits depth_insufficient and does not count shallow squats", () => {
    const tracker = createExerciseTracker("squat");
    const errors: string[] = [];
    const reps: number[] = [];

    const sequence = [175, 145, 128, 125, 130, 160, 175, 175];
    sequence.forEach((angle, idx) => {
      const out = tracker.process(makeSquatPose(angle), idx * 200);
      if (out.repCount !== undefined) reps.push(out.repCount);
      if (out.error) errors.push(out.error.code);
    });

    expect(reps).toEqual([]);
    expect(errors).toContain("depth_insufficient");
  });
});

describe("PushupTracker", () => {
  it("counts a valid push-up using the most visible side", () => {
    const tracker = createExerciseTracker("pushup");
    const reps: number[] = [];

    const sequence = [172, 168, 140, 115, 90, 88, 95, 130, 165, 172];
    sequence.forEach((angle, idx) => {
      const out = tracker.process(makeHorizontalPose(angle), idx * 150);
      if (out.repCount !== undefined) reps.push(out.repCount);
    });

    expect(reps).toEqual([1]);
  });

  it("flags back_rounded when hips sag during push-ups", () => {
    const tracker = createExerciseTracker("pushup");
    const errors: string[] = [];

    for (let i = 0; i < 10; i += 1) {
      const out = tracker.process(makeHorizontalPose(170, true), i * 100);
      if (out.error) errors.push(out.error.code);
    }

    expect(errors).toContain("back_rounded");
  });
});

describe("PlankTracker", () => {
  it("advances conditional timer only while body alignment is valid", () => {
    const tracker = createExerciseTracker("plank");
    const seconds: number[] = [];
    const errors: string[] = [];

    // 1.5 seconds in valid forearm plank (~90 deg elbow, ~180 deg body line)
    for (let t = 0; t <= 1500; t += 100) {
      const out = tracker.process(makeHorizontalPose(90, false), t);
      if (out.repCount !== undefined) seconds.push(out.repCount);
      expect(out.telemetry.timerActive).toBe(true);
    }
    expect(seconds).toEqual([1]);

    // 1.0 second with hip sag -> timer pauses and emits back_rounded
    for (let t = 1600; t <= 2600; t += 100) {
      const out = tracker.process(makeHorizontalPose(90, true), t);
      if (out.repCount !== undefined) seconds.push(out.repCount);
      if (out.error) errors.push(out.error.code);
    }
    expect(seconds).toEqual([1]);
    expect(errors).toContain("back_rounded");

    // 1.0 more second aligned -> timer resumes to 2s
    for (let t = 2700; t <= 3600; t += 100) {
      const out = tracker.process(makeHorizontalPose(90, false), t);
      if (out.repCount !== undefined) seconds.push(out.repCount);
    }
    expect(seconds).toEqual([1, 2]);
  });

  it("emits trackingLost after missing landmarks and trackingRecovered when back", () => {
    const tracker = createExerciseTracker("plank");
    let lostCount = 0;
    let recoveredCount = 0;

    for (let i = 0; i < 20; i += 1) {
      const out = tracker.process(null, i * 40);
      if (out.trackingLost) lostCount += 1;
    }
    expect(lostCount).toBe(1);

    const back = tracker.process(makeHorizontalPose(90, false), 1000);
    if (back.trackingRecovered) recoveredCount += 1;
    expect(recoveredCount).toBe(1);
  });
});
