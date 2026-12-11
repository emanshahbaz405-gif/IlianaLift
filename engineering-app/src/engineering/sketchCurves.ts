export type SketchCurvePoint = { x: number; y: number };
export type SketchCurveDefinition = { kind: "arc" | "spline"; points: SketchCurvePoint[]; radius?: number; startAngleRad?: number; endAngleRad?: number; degree?: number; weights?: number[]; knots?: number[] };
const boundedSegments = (n: number) => Math.max(2, Math.min(4096, Math.floor(Number.isFinite(n) ? n : 64)));
function validKnots(points: SketchCurvePoint[], degree: number, knots: number[]) {
  return points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)) &&
    Number.isInteger(degree) && degree >= 1 && degree < points.length &&
    knots.length === points.length + degree + 1 && knots.every(Number.isFinite) &&
    knots.every((value, index) => index === 0 || value >= knots[index - 1]) &&
    knots[degree] < knots[points.length] && Number.isFinite(knots[points.length]) &&
    knots[points.length] > knots[degree];
}
function deBoor(points: SketchCurvePoint[], degree: number, knots: number[], weights: number[], u: number): SketchCurvePoint {
  const last = points.length - 1, high = knots[last + 1];
  u = Math.max(knots[degree], Math.min(high, u));
  let span = last;
  if (u < high) { let low = degree, upper = last + 1; while (low < upper) { const mid = Math.floor((low + upper) / 2); if (u < knots[mid]) upper = mid; else if (u >= knots[mid + 1]) low = mid + 1; else { low = mid; break; } } span = Math.min(last, low); }
  const work = Array.from({ length: degree + 1 }, (_, j) => { const i = span - degree + j, w = weights[i]; return { x: points[i].x * w, y: points[i].y * w, w }; });
  for (let level = 1; level <= degree; level++) for (let j = degree; j >= level; j--) {
    const i = span - degree + j, denominator = knots[i + degree - level + 1] - knots[i], alpha = Math.abs(denominator) < 1e-14 ? 0 : (u - knots[i]) / denominator;
    work[j] = { x: (1 - alpha) * work[j - 1].x + alpha * work[j].x, y: (1 - alpha) * work[j - 1].y + alpha * work[j].y, w: (1 - alpha) * work[j - 1].w + alpha * work[j].w };
  }
  const result = work[degree]; if (!Number.isFinite(result.w) || Math.abs(result.w) < 1e-14) throw new Error("وزن منحنی NURBS نامعتبر است.");
  return { x: result.x / result.w, y: result.y / result.w };
}
export function sampleArcCurve(entity: SketchCurveDefinition, segments = 64): SketchCurvePoint[] {
  const center = entity.points[0] || { x: 0, y: 0 }, radius = Number(entity.radius), start = Number(entity.startAngleRad ?? 0), end = Number(entity.endAngleRad ?? Math.PI);
  if (![center.x, center.y, radius, start, end].every(Number.isFinite) || radius <= 0) throw new Error("تعریف Arc معتبر نیست؛ شعاع باید مثبت باشد.");
  const sweep = end - start, count = Math.max(2, Math.min(4096, Math.ceil(Math.abs(sweep) / (Math.PI * 2) * boundedSegments(segments))));
  return Array.from({ length: count + 1 }, (_, i) => { const a = start + sweep * i / count; return { x: center.x + Math.cos(a) * radius, y: center.y + Math.sin(a) * radius }; });
}
export function sampleRationalBSpline(entity: SketchCurveDefinition, segments = 64): SketchCurvePoint[] | null {
  const points = entity.points; if (points.length < 2) return points.map(p => ({ ...p }));
  const degree = Math.max(1, Math.min(points.length - 1, Math.floor(entity.degree || 3))), knots = entity.knots || [];
  if (!knots.length) return null;
  if (!validKnots(points, degree, knots)) throw new Error("بردار گره‌های NURBS با درجه و نقاط کنترل سازگار نیست.");
  for (let index = 0; index < knots.length;) { let next=index+1; while(next<knots.length&&knots[next]===knots[index])next++; if(next-index>degree+1)throw new Error("تکرار گره NURBS از درجه منحنی بیشتر است."); index=next; }
  if (entity.weights && entity.weights.length !== points.length) throw new Error("تعداد وزن‌های NURBS باید با تعداد نقاط کنترل برابر باشد.");
  const weights = entity.weights || points.map(() => 1);
  if (weights.some(w => !Number.isFinite(w) || w <= 0)) throw new Error("وزن‌های NURBS باید مثبت و محدود باشند.");
  const count = boundedSegments(segments), low = knots[degree], high = knots[points.length];
  return Array.from({ length: count + 1 }, (_, i) => deBoor(points, degree, knots, weights, low + (high - low) * i / count));
}