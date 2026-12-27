import type { EngineeringPart } from "./engineeringProjectModel";
import { inspectOcctAssemblyInterferences, type OcctInterferencePair } from "./occtInterference";
import { simulateDoorMechanismMotion } from "./mechanismAssemblyIntegration";

export type DoorCollisionCategory = "leaf" | "frame" | "cabin" | "operator";
export type DoorCollisionFinding = {
  phase: "opening" | "closing";
  frameIndex: number;
  commandMm: number;
  category: DoorCollisionCategory;
  pair: OcctInterferencePair;
};
export type DoorMechanismCollisionReport = {
  status: "clear" | "blocked" | "review";
  travelMm: number;
  sampledFrames: number;
  checkedPairs: number;
  findings: DoorCollisionFinding[];
  unverifiedPartIds: string[];
  reason: string;
};

const kindsOf = (part: EngineeringPart) => [part.kind, part.componentRole || ""].map(value => value.toLowerCase());
export function classifyDoorCollisionPair(first: EngineeringPart, second: EngineeringPart): DoorCollisionCategory | null {
  const firstKinds = kindsOf(first), secondKinds = kindsOf(second);
  const aLeaf = firstKinds.includes("door-leaf");
  const bLeaf = secondKinds.includes("door-leaf");
  if (!aLeaf && !bLeaf) return null;
  const otherKinds = aLeaf ? secondKinds : firstKinds;
  if (otherKinds.includes("door-leaf")) return "leaf";
  if (otherKinds.some(role => /door[-_ ]?(frame|jamb|header|sill|track)|frame|jamb/.test(role))) return "frame";
  if (otherKinds.some(role => role === "car" || role === "cabin" || role.startsWith("cabin-") || role.includes("cabin"))) return "cabin";
  if (otherKinds.some(role => role.includes("operator"))) return "operator";
  return null;
}

export async function inspectDoorMechanismMotionCollisions(
  parts: EngineeringPart[],
  travelMm: number,
  frameCount = 7,
  inspect = inspectOcctAssemblyInterferences,
): Promise<DoorMechanismCollisionReport> {
  if (!Number.isFinite(travelMm) || travelMm <= 0) {
    return { status: "blocked", travelMm, sampledFrames: 0, checkedPairs: 0, findings: [], unverifiedPartIds: [], reason: "کورس حرکت باید عددی مثبت و بر حسب میلی‌متر باشد." };
  }
  const leaves = parts.filter(part => part.kind === "door-leaf" || part.componentRole === "door-leaf");
  if (!leaves.length) {
    return { status: "blocked", travelMm, sampledFrames: 0, checkedPairs: 0, findings: [], unverifiedPartIds: [], reason: "هیچ لته مستقلی در اسمبلی درب وجود ندارد." };
  }
  const relevant = parts.filter(part => classifyDoorCollisionPair(leaves[0], part) !== null || leaves.some(leaf => leaf.id === part.id));
  const unverifiedPartIds = relevant.filter(part => !part.occtMesh?.brep || part.geometryStatus === "stale").map(part => part.id);
  const opening = simulateDoorMechanismMotion(parts, 0, travelMm, frameCount);
  if (opening.status === "blocked") {
    return { status: "blocked", travelMm, sampledFrames: 0, checkedPairs: 0, findings: [], unverifiedPartIds, reason: opening.reason };
  }
  const closing = simulateDoorMechanismMotion(parts, travelMm, 0, frameCount);
  if (closing.status === "blocked") {
    return { status: "blocked", travelMm, sampledFrames: opening.frames.length, checkedPairs: 0, findings: [], unverifiedPartIds, reason: closing.reason };
  }
  const findings: DoorCollisionFinding[] = [];
  let checkedPairs = 0;
  let sampledFrames = 0;
  const passes = [
    { phase: "opening" as const, frames: opening.frames },
    { phase: "closing" as const, frames: closing.frames },
  ];
  for (const pass of passes) {
    for (const frame of pass.frames) {
      const frameRelevant = frame.parts.filter(part => relevant.some(item => item.id === part.id));
      const exactParts = frameRelevant.filter(part => typeof part.occtMesh?.brep === "string" && part.occtMesh.brep.length > 0 && part.geometryStatus !== "stale");
      sampledFrames++;
      if (exactParts.length < 2) continue;
      const report = await inspect(exactParts, { volumeToleranceMm3: 0.001, distanceToleranceMm: 0.001, timeoutMs: 60000 });
      checkedPairs += report.checkedPairs;
      const diagnostics = report.pairDiagnostics?.length ? report.pairDiagnostics : report.results;
      const byId = new Map(frameRelevant.map(part => [part.id, part]));
      for (const pair of diagnostics) {
        const first = byId.get(pair.firstId), second = byId.get(pair.secondId);
        if (!first || !second) continue;
        const category = classifyDoorCollisionPair(first, second);
        if (!category || pair.kind === "separated") continue;
        const commandMm = pass.phase === "opening" ? travelMm * frame.index / Math.max(1, frameCount - 1) : travelMm * (frameCount - 1 - frame.index) / Math.max(1, frameCount - 1);
        findings.push({ phase: pass.phase, frameIndex: frame.index, commandMm, category, pair });
      }
    }
  }
  const hasInterference = findings.some(item => item.pair.kind === "volume-interference");
  const hasUnresolved = unverifiedPartIds.length > 0 || findings.some(item => item.pair.kind === "calculation-error");
  const hasContact = findings.some(item => item.pair.kind === "geometric-contact");
  const status = hasInterference ? "blocked" : hasUnresolved || hasContact ? "review" : "clear";
  return {
    status, travelMm, sampledFrames, checkedPairs, findings, unverifiedPartIds,
    reason: hasInterference
      ? "تداخل حجمی B-rep در مسیر حرکت درب شناسایی شد؛ حرکت مسدود است."
      : hasUnresolved
        ? "بخشی از هندسه فاقد B-rep معتبر یا دارای خطای محاسبه است؛ نتیجه عدم برخورد قابل تأیید نیست."
        : hasContact
          ? "تماس هندسی ثبت شد و باید از نظر تماس طراحی‌شده/ناخواسته بازبینی شود."
          : "در تمام فریم‌های نمونه‌برداری‌شده، جفت‌های B-rep مرتبط جدا از هم بودند؛ این نتیجه فقط هندسه‌های دقیق موجود را پوشش می‌دهد.",
  };
}
