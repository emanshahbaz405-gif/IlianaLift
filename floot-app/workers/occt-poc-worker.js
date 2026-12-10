import { OcctKernel } from "https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/+esm";

const WASM_URL = "https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/dist/occt-wasm.wasm";

self.addEventListener("message", async (event) => {
  if (event.data?.type !== "run-geometry-poc") return;

  const startedAt = performance.now();
  let kernel;
  let base;
  let cutter;
  let result;
  const stage = (name) => self.postMessage({ type: "geometry-poc-stage", stage: name, elapsedMs: Math.round(performance.now() - startedAt) });

  try {
    stage("loading-typescript-wrapper");
    kernel = await OcctKernel.init({ wasm: WASM_URL });
    stage("kernel-initialized");

    // A 10 × 20 × 30 mm box has 6,000 mm³ volume.
    // Removing a 2 × 2 × 30 mm box leaves 5,880 mm³.
    base = kernel.makeBox(10, 20, 30);
    cutter = kernel.makeBox(2, 2, 30);
    stage("primitives-created");

    result = kernel.cut(base, cutter);
    stage("boolean-cut-complete");

    const valid = kernel.isValid(result);
    const volumeMm3 = kernel.getVolume(result);
    stage("shape-validated");

    const mesh = kernel.tessellate(result);
    stage("tessellation-complete");

    const step = kernel.exportStep(result);
    const payload = {
      type: "geometry-poc-result",
      packageVersion: "5.27.0",
      occtVersion: "8.0.1",
      valid,
      volumeMm3,
      expectedVolumeMm3: 5880,
      volumeErrorMm3: Math.abs(volumeMm3 - 5880),
      triangleCount: mesh.triangleCount,
      vertexCount: mesh.positions.length / 3,
      stepBytes: new TextEncoder().encode(step).length,
      stepHeader: step.slice(0, 30),
      elapsedMs: Math.round(performance.now() - startedAt),
      positions: mesh.positions,
      normals: mesh.normals,
      indices: mesh.indices,
    };

    self.postMessage(payload, [
      mesh.positions.buffer,
      mesh.normals.buffer,
      mesh.indices.buffer,
    ]);
  } catch (error) {
    self.postMessage({
      type: "geometry-poc-error",
      message: error instanceof Error ? error.message : String(error),
      elapsedMs: Math.round(performance.now() - startedAt),
    });
  } finally {
    if (kernel) {
      try { if (result !== undefined) kernel.release(result); } catch {}
      try { if (cutter !== undefined) kernel.release(cutter); } catch {}
      try { if (base !== undefined) kernel.release(base); } catch {}
      try { kernel.dispose(); } catch {}
    }
  }
});
