export type CadConstraintAxis = "x" | "y" | "z";
export type CadConstraintRelation = "offset" | "equal-size";
export type CadConstraint = {
  id: string;
  sourcePartId: string;
  targetPartId: string;
  axis: CadConstraintAxis;
  relation: CadConstraintRelation;
  offsetMm: number;
};

export function solveCadConstraints<T extends { id: string; x: number; y: number; z: number; width: number; depth: number; height: number }>(
  inputParts: T[],
  constraints: CadConstraint[] = [],
): T[] {
  const parts = inputParts.map(part => ({ ...part }));
  const byId = new Map(parts.map(part => [part.id, part]));
  for (const constraint of constraints) {
    if (!constraint.id || constraint.sourcePartId === constraint.targetPartId || !Number.isFinite(constraint.offsetMm)) continue;
    const source = byId.get(constraint.sourcePartId);
    const target = byId.get(constraint.targetPartId);
    if (!source || !target) continue;
    if (constraint.relation === "offset") {
      if (constraint.axis === "x") target.x = source.x + constraint.offsetMm;
      if (constraint.axis === "y") target.y = source.y + constraint.offsetMm;
      if (constraint.axis === "z") target.z = source.z + constraint.offsetMm;
    } else {
      if (constraint.axis === "x") target.width = source.width;
      if (constraint.axis === "y") target.depth = source.depth;
      if (constraint.axis === "z") target.height = source.height;
    }
  }
  return parts;
}

export function validateCadConstraints(
  parts: Array<{ id: string }>,
  constraints: CadConstraint[] = [],
): string[] {
  const ids = new Set(parts.map(part => part.id));
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const constraint of constraints) {
    if (!ids.has(constraint.sourcePartId) || !ids.has(constraint.targetPartId)) {
      errors.push(`قید ${constraint.id} به قطعه‌ای اشاره می‌کند که در اسمبلی وجود ندارد.`);
      continue;
    }
    if (constraint.sourcePartId === constraint.targetPartId) errors.push(`قید ${constraint.id} نمی‌تواند یک قطعه را به خودش متصل کند.`);
    if (!Number.isFinite(constraint.offsetMm)) errors.push(`مقدار قید ${constraint.id} معتبر نیست.`);
    const signature = [constraint.sourcePartId, constraint.targetPartId, constraint.relation, constraint.axis].join(":");
    if (seen.has(signature)) errors.push(`قید تکراری برای ${constraint.targetPartId} تعریف شده است.`);
    seen.add(signature);
  }
  return errors;
}
