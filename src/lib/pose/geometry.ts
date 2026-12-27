export type PosePoint = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

export type BodySide = "left" | "right";

export const POSE_LANDMARK = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export function calculateAngle(a: PosePoint, b: PosePoint, c: PosePoint): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB < 1e-6 || magCB < 1e-6) return 180;
  const cosine = Math.max(-1, Math.min(1, (abx * cbx + aby * cby) / (magAB * magCB)));
  return (Math.acos(cosine) * 180) / Math.PI;
}

/**
 * Angle in degrees [0..90] between the segment (top -> bottom) and the vertical axis.
 * 0 = vertical, 90 = horizontal.
 */
export function calculateVerticalTilt(top: PosePoint, bottom: PosePoint): number {
  const dx = Math.abs(top.x - bottom.x);
  const dy = Math.abs(bottom.y - top.y);
  if (dx < 1e-6 && dy < 1e-6) return 0;
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

export function averageVisibility(points: Array<PosePoint | undefined>): number {
  if (points.length === 0) return 0;
  let sum = 0;
  for (const point of points) {
    if (!point) return 0;
    sum += point.visibility ?? 1;
  }
  return sum / points.length;
}

export function hasMinimumVisibility(points: Array<PosePoint | undefined>, minVis = 0.45): boolean {
  return points.every((point) => point !== undefined && (point.visibility ?? 1) >= minVis);
}

export function pickBestSide(
  landmarks: PosePoint[],
  leftIndices: number[],
  rightIndices: number[],
): { side: BodySide; points: PosePoint[]; visibility: number } | null {
  const leftPoints = leftIndices.map((index) => landmarks[index]);
  const rightPoints = rightIndices.map((index) => landmarks[index]);

  const leftOk = hasMinimumVisibility(leftPoints);
  const rightOk = hasMinimumVisibility(rightPoints);

  if (!leftOk && !rightOk) return null;

  const leftVis = leftOk ? averageVisibility(leftPoints) : -1;
  const rightVis = rightOk ? averageVisibility(rightPoints) : -1;

  if (leftVis >= rightVis) {
    return { side: "left", points: leftPoints as PosePoint[], visibility: leftVis };
  }
  return { side: "right", points: rightPoints as PosePoint[], visibility: rightVis };
}

export function smoothAngle(prev: number | null, next: number, alpha = 0.35): number {
  if (prev === null) return next;
  return prev * (1 - alpha) + next * alpha;
}
