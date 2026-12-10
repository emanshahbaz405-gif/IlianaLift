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
  for (let pass = 0; pass < Math.max(1, constraints.length); pass++) {
    let changed = false;
    for (const constraint of constraints) {
      if (!constraint.id || constraint.sourcePartId === constraint.targetPartId || !Number.isFinite(constraint.offsetMm)) continue;
      const source = byId.get(constraint.sourcePartId);
      const target = byId.get(constraint.targetPartId);
      if (!source || !target) continue;
      if (constraint.relation === "offset") {
        const next = (constraint.axis === "x" ? source.x : constraint.axis === "y" ? source.y : source.z) + constraint.offsetMm;
        const current = constraint.axis === "x" ? target.x : constraint.axis === "y" ? target.y : target.z;
        if (Math.abs(current - next) > 1e-9) changed = true;
        if (constraint.axis === "x") target.x = next;
        if (constraint.axis === "y") target.y = next;
        if (constraint.axis === "z") target.z = next;
      } else {
        const next = constraint.axis === "x" ? source.width : constraint.axis === "y" ? source.depth : source.height;
        const current = constraint.axis === "x" ? target.width : constraint.axis === "y" ? target.depth : target.height;
        if (Math.abs(current - next) > 1e-9) changed = true;
        if (constraint.axis === "x") target.width = next;
        if (constraint.axis === "y") target.depth = next;
        if (constraint.axis === "z") target.height = next;
      }
    }
    if (!changed) break;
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
  const driven = new Set<string>();
  for (const constraint of constraints) {
    if (!ids.has(constraint.sourcePartId) || !ids.has(constraint.targetPartId)) {
      errors.push(`قید ${constraint.id} به قطعه‌ای اشاره می‌کند که در اسمبلی وجود ندارد.`);
      continue;
    }
    if (constraint.sourcePartId === constraint.targetPartId) errors.push(`قید ${constraint.id} نمی‌تواند یک قطعه را به خودش متصل کند.`);
    if (!Number.isFinite(constraint.offsetMm)) errors.push(`مقدار قید ${constraint.id} معتبر نیست.`);
    const signature = [constraint.sourcePartId, constraint.targetPartId, constraint.relation, constraint.axis].join(":");
    const drivenKey = [constraint.targetPartId, constraint.relation, constraint.axis].join(":");
    if (seen.has(signature)) errors.push(`قید تکراری برای ${constraint.targetPartId} تعریف شده است.`);
    if (driven.has(drivenKey) && !seen.has(signature)) errors.push(`چند قید هم‌زمان یک ویژگی از قطعه ${constraint.targetPartId} را کنترل می‌کنند.`);
    seen.add(signature);
    driven.add(drivenKey);
  }
  return errors;
}
