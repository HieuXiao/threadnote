import { type Point } from '@/types';

export const MIN_LABEL_POSITION = 0.12;
export const MAX_LABEL_POSITION = 0.88;

export interface ThreadCurveGeometry {
  start: Point;
  end: Point;
  midpoint: Point;
  points: Point[];
  svgPath: string;
  /** Angle in degrees near target for directional chevron. */
  forwardAngleDeg: number;
  /** Point near target for forward chevron. */
  forwardMarker: Point;
  /** Angle in degrees near source pointing back to source. */
  backwardAngleDeg: number;
  /** Point near source for backward chevron. */
  backwardMarker: Point;
  /** Sampled polyline points [x0, y0, x1, y1, ...] along the catenary. */
  sampledPoints: number[];
}

export function clampLabelPosition(t: number): number {
  return Math.min(MAX_LABEL_POSITION, Math.max(MIN_LABEL_POSITION, t));
}

/**
 * Evaluates a point along the sampled catenary curve at normalized parameter t ∈ [0, 1].
 */
export function evaluateCurveAt(points: Point[], t: number): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0]!;

  const clamped = Math.min(1, Math.max(0, t));
  const scaled = clamped * (points.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;

  const p0 = points[idx] ?? points[0]!;
  const p1 = points[Math.min(points.length - 1, idx + 1)] ?? p0;

  return {
    x: p0.x + (p1.x - p0.x) * frac,
    y: p0.y + (p1.y - p0.y) * frac,
  };
}

/**
 * Projects a world-space point onto the nearest location along the sampled catenary curve,
 * returning a clamped normalized position t ∈ [0.12, 0.88].
 */
export function projectPointOntoCurve(points: Point[], target: Point): number {
  if (points.length < 2) return 0.5;

  let bestT = 0.5;
  let bestDistSq = Infinity;
  const segCount = points.length - 1;

  for (let i = 0; i < segCount; i += 1) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    const localT =
      lenSq > 1e-6
        ? Math.min(1, Math.max(0, ((target.x - a.x) * abx + (target.y - a.y) * aby) / lenSq))
        : 0;
    const px = a.x + abx * localT;
    const py = a.y + aby * localT;
    const dx = target.x - px;
    const dy = target.y - py;
    const distSq = dx * dx + dy * dy;

    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestT = (i + localT) / segCount;
    }
  }

  return clampLabelPosition(bestT);
}

/**
 * Solves sinh(u) / u = target (target > 1) using Newton-Raphson iteration.
 */
function solveSinhOverU(target: number): number {
  if (target <= 1.0000001) return 0.0001;

  let u =
    target < 3
      ? Math.sqrt(6 * (target - 1))
      : Math.log(2 * target) + Math.log(Math.log(2 * target) + 1);

  for (let i = 0; i < 16; i += 1) {
    const sh = Math.sinh(u);
    const ch = Math.cosh(u);
    const f = sh / u - target;
    const df = (u * ch - sh) / (u * u);
    if (Math.abs(df) < 1e-12) break;
    const step = f / df;
    u = Math.max(1e-5, u - step);
    if (Math.abs(step) < 1e-9) break;
  }

  return u;
}

/**
 * Computes a taut, physically accurate hanging catenary curve under uniform downward gravity (+Y).
 * Default slackFactor (0.0045) keeps the string nicely tensioned with only a subtle natural gravity sag.
 */
export function computeThreadCurve(
  start: Point,
  end: Point,
  slackFactor = 0.0045,
): ThreadCurveGeometry {
  const segments = 32;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const horizontalSpan = Math.abs(dx);
  const distance = Math.hypot(dx, dy);

  const pts: Point[] = [];

  if (distance < 1 || horizontalSpan < 2.5) {
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      pts.push({
        x: start.x + dx * t,
        y: start.y + dy * t,
      });
    }
  } else {
    const reversed = start.x > end.x;
    const p1 = reversed ? end : start;
    const p2 = reversed ? start : end;

    const H = p2.x - p1.x;
    const y1Up = -p1.y;
    const y2Up = -p2.y;
    const deltaYUp = y2Up - y1Up;

    // Tight string tension: slight realistic slack under gravity
    const extraSlack = Math.min(8, Math.max(0.5, H * slackFactor));
    const L = distance + extraSlack;

    const radical = Math.sqrt(Math.max(H * H * 1.00005, L * L - deltaYUp * deltaYUp));
    const ratio = radical / H;
    const u = solveSinhOverU(ratio);
    const a = H / (2 * u);

    const sinhHalf = Math.sinh(H / (2 * a));
    const xc = (p1.x + p2.x) / 2 - a * Math.asinh(deltaYUp / (2 * a * sinhHalf));
    const C = y1Up - a * Math.cosh((p1.x - xc) / a);

    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const x = p1.x + H * t;
      const yUp = a * Math.cosh((x - xc) / a) + C;
      pts.push({ x, y: -yUp });
    }

    if (reversed) {
      pts.reverse();
    }
  }

  const sampledPoints: number[] = [];
  const pathParts: string[] = [];
  for (let i = 0; i < pts.length; i += 1) {
    const pt = pts[i];
    if (!pt) continue;
    sampledPoints.push(pt.x, pt.y);
    pathParts.push(`${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }

  const midpoint = evaluateCurveAt(pts, 0.5);

  const fwdIdx = Math.min(pts.length - 2, Math.floor(pts.length * 0.78));
  const fwdPrev = pts[Math.max(0, fwdIdx - 1)] ?? start;
  const fwdCurr = pts[fwdIdx] ?? midpoint;
  const fwdNext = pts[Math.min(pts.length - 1, fwdIdx + 1)] ?? end;
  const forwardAngleDeg =
    (Math.atan2(fwdNext.y - fwdPrev.y, fwdNext.x - fwdPrev.x) * 180) / Math.PI;

  const bwdIdx = Math.max(1, Math.floor(pts.length * 0.22));
  const bwdPrev = pts[Math.max(0, bwdIdx - 1)] ?? start;
  const bwdCurr = pts[bwdIdx] ?? midpoint;
  const bwdNext = pts[Math.min(pts.length - 1, bwdIdx + 1)] ?? end;
  const backwardAngleDeg =
    (Math.atan2(bwdPrev.y - bwdNext.y, bwdPrev.x - bwdNext.x) * 180) / Math.PI;

  return {
    start,
    end,
    midpoint,
    points: pts,
    svgPath: pathParts.join(' '),
    forwardAngleDeg,
    forwardMarker: fwdCurr,
    backwardAngleDeg,
    backwardMarker: bwdCurr,
    sampledPoints,
  };
}
