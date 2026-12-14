import type { EngineeringPart } from "./engineeringProjectModel";
import { OCCT_CAD_WORKER_URL } from "./occtRuntime";

export type OcctInterferenceKind =
  | "volume-interference"
  | "geometric-contact"
  | "separated"
  | "calculation-error";

export type OcctInterferencePair = {
  firstId: string;
  secondId: string;
  kind: OcctInterferenceKind;
  overlapVolumeMm3?: number;
  minimumDistanceMm?: number;
  distanceToleranceMm?: number;
  topology?: { solid?: number; shell?: number; face?: number; wire?: number; edge?: number; vertex?: number };
  contactDimension?: "face" | "edge" | "vertex" | "proximity" | "overlap-below-tolerance" | "unresolved";
  valid?: boolean;
  message?: string;
};

export type OcctInterferenceReport = {
  type: "occt-interference-result";
  results: OcctInterferencePair[];
  pairDiagnostics: OcctInterferencePair[];
  checkedPairs: number;
  volumeToleranceMm3: number;
  distanceToleranceMm: number;
};

export async function inspectOcctAssemblyInterferences(
  parts: EngineeringPart[],
  options: { volumeToleranceMm3?: number; distanceToleranceMm?: number; timeoutMs?: number } = {},
): Promise<OcctInterferenceReport> {
  const exactParts = parts.filter(part => typeof part.occtMesh?.brep === "string" && part.occtMesh.brep.length > 0);
  if (exactParts.length < 2) throw new Error("برای بررسی دقیق، دست‌کم دو قطعه دارای B-rep لازم است.");
  const checkedPairs = exactParts.length * (exactParts.length - 1) / 2;
  if (checkedPairs > 3000) throw new Error("تعداد جفت‌های B-rep از سقف ایمن ۳۰۰۰ بیشتر است.");

  const response = await fetch(OCCT_CAD_WORKER_URL);
  if (!response.ok) throw new Error("دریافت Worker هندسه دقیق OCCT ناموفق بود.");
  const source = await response.text();
  const blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(blobUrl, { type: "module" });

  try {
    return await new Promise<OcctInterferenceReport>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        reject(new Error("مهلت بررسی دقیق OCCT به پایان رسید."));
      }, Math.max(1000, options.timeoutMs ?? 120_000));
      const finish = (callback: () => void) => {
        window.clearTimeout(timeout);
        callback();
      };
      worker.onmessage = (event: MessageEvent<Record<string, unknown>>) => {
        const data = event.data;
        if (data?.type === "occt-solid-error") {
          finish(() => reject(new Error(String(data.message || "خطای محاسبه OCCT"))));
          return;
        }
        if (data?.type !== "occt-interference-result") return;
        finish(() => resolve(data as unknown as OcctInterferenceReport));
      };
      worker.onerror = (event: ErrorEvent) => {
        finish(() => reject(new Error(event.message || "خطای Worker در بررسی تداخل OCCT")));
      };
      worker.postMessage({
        type: "interference-check",
        parts: exactParts.map(part => ({
          id: part.id,
          name: part.name,
          brep: part.occtMesh!.brep,
          x: part.x, y: part.y, z: part.z,
          width: part.width, depth: part.depth, height: part.height,
          rotationX: part.rotationX || 0,
          rotationY: part.rotationY || 0,
          rotationZ: part.rotationZ || 0,
        })),
        volumeToleranceMm3: options.volumeToleranceMm3 ?? 0.001,
        distanceToleranceMm: options.distanceToleranceMm ?? 0.001,
      });
    });
  } finally {
    worker.terminate();
    URL.revokeObjectURL(blobUrl);
  }
}
