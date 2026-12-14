import { test, expect } from "./node_modules/@playwright/test/index.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

test("OCCT reports volume overlap, separation and distance-only contact without overclaiming topology", async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const run = async payload => page.evaluate(request => new Promise(resolve => {
    const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(value);
    };
    const timer = setTimeout(() => finish({ type: "test-timeout", message: "Worker timeout" }), 60_000);
    worker.onmessage = event => finish(event.data);
    worker.onerror = event => finish({ type: "worker-error", message: event.message });
    worker.postMessage(request);
  }), payload);

  const failures = [];
  const records = [];
  const box = await run({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } });
  expect(box.type).toBe("occt-primitive-result");
  expect(box.valid).toBe(true);
  expect(Math.abs(box.volumeMm3 - 1000)).toBeLessThan(0.001);

  const scenarios = [
    { name: "volume-overlap", offset: [9, 0, 0], kind: "volume-interference", volume: 100 },
    { name: "separated-0.01mm", offset: [10.01, 0, 0], kind: "separated", distance: 0.01 },
    { name: "face-aligned-contact", offset: [10, 0, 0], kind: "geometric-contact", dimension: "proximity" },
    { name: "edge-aligned-contact", offset: [10, 10, 0], kind: "geometric-contact", dimension: "proximity" },
    { name: "vertex-aligned-contact", offset: [10, 10, 10], kind: "geometric-contact", dimension: "proximity" },
    { name: "sub-volume-tolerance-overlap", offset: [9.9999, 0, 0], kind: "geometric-contact", volume: 0.01 },
  ];

  for (const scenario of scenarios) {
    const [x, y, z] = scenario.offset;
    const moved = await run({
      type: "transform-solid", operation: "translate", brep: box.brep,
      parameters: { x, y, z },
    });
    const actual = moved?.brep ? await run({
      type: "interference-check",
      parts: [{ id: "reference-box", brep: box.brep }, { id: scenario.name, brep: moved.brep }],
      volumeToleranceMm3: 0.1,
      distanceToleranceMm: 0.001,
    }) : { type: "transform-error", message: moved?.message || moved?.type };
    const pair = actual?.pairDiagnostics?.[0];
    let passed = actual?.type === "occt-interference-result" &&
      actual.checkedPairs === 1 && actual.pairDiagnostics?.length === 1 &&
      actual.distanceToleranceMm === 0.001 &&
      pair?.kind === scenario.kind &&
      Number.isFinite(pair?.minimumDistanceMm) &&
      pair?.minimumDistanceMm >= 0;
    if (scenario.distance !== undefined) passed = passed &&
      Math.abs(pair.minimumDistanceMm - scenario.distance) <= 1e-6 &&
      actual.results.length === 0;
    if (scenario.volume !== undefined) passed = passed &&
      Math.abs(pair.overlapVolumeMm3 - scenario.volume) <= 0.01;
    if (scenario.kind === "volume-interference") passed = passed &&
      actual.results[0]?.kind === "volume-interference";
    if (scenario.kind === "geometric-contact") passed = passed &&
      actual.results[0]?.kind === "geometric-contact" &&
      pair.minimumDistanceMm <= 0.001;
    if (scenario.dimension) passed = passed && pair.contactDimension === scenario.dimension;
    if (scenario.name === "sub-volume-tolerance-overlap") passed = passed && pair.contactDimension === "overlap-below-tolerance";
    const record = {
      name: scenario.name,
      input: { translationMm: { x, y, z }, volumeToleranceMm3: 0.1, distanceToleranceMm: 0.001 },
      expected: { kind: scenario.kind, distanceMm: scenario.distance, overlapVolumeMm3: scenario.volume, dimension: scenario.dimension },
      actual,
      passed,
    };
    records.push(record);
    if (!passed) failures.push(record);
  }

  const dir = testInfo.outputPath("occt-contact");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "contact-report.json"), JSON.stringify({
    engine: "occt-wasm@5.27.0",
    browser: await page.evaluate(() => navigator.userAgent),
    volumeToleranceMm3: 0.1,
    distanceToleranceMm: 0.001,
    records,
    failures,
  }, null, 2));
  await writeFile(join(dir, "reference-box-10mm.brep"), box.brep, "utf8");
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});


test("OCCT applies the current CAD assembly placement and uniform scale before exact checks", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const run = async payload => page.evaluate(request => new Promise(resolve => {
    const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
    const timer = setTimeout(() => { worker.terminate(); resolve({ type: "test-timeout" }); }, 60_000);
    worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
    worker.onerror = event => { clearTimeout(timer); worker.terminate(); resolve({ type: "worker-error", message: event.message }); };
    worker.postMessage(request);
  }), payload);

  const box = await run({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } });
  expect(box.type).toBe("occt-primitive-result");
  const base = { brep: box.brep, width: 10, depth: 10, height: 10, y: 0, z: 0 };
  const translated = await run({
    type: "interference-check",
    parts: [
      { ...base, id: "fixed", x: 0 },
      { ...base, id: "moved", x: 9 },
    ],
    volumeToleranceMm3: 0.1,
    distanceToleranceMm: 0.001,
  });
  expect(translated.type).toBe("occt-interference-result");
  expect(translated.pairDiagnostics[0].kind).toBe("volume-interference");
  expect(Math.abs(translated.pairDiagnostics[0].overlapVolumeMm3 - 100)).toBeLessThan(0.01);

  const scaled = await run({
    type: "interference-check",
    parts: [
      { ...base, id: "reference", x: 0 },
      { ...base, id: "uniformly-scaled", x: 0, width: 20, depth: 20, height: 20 },
    ],
    volumeToleranceMm3: 0.1,
    distanceToleranceMm: 0.001,
  });
  expect(scaled.type).toBe("occt-interference-result");
  expect(scaled.pairDiagnostics[0].kind).toBe("volume-interference");
  expect(Math.abs(scaled.pairDiagnostics[0].overlapVolumeMm3 - 1000)).toBeLessThan(0.01);

  const rectangular = await run({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 20, height: 10 } });
  expect(rectangular.type).toBe("occt-primitive-result");
  const rotated = await run({
    type: "interference-check",
    parts: [
      { id: "stationary-rectangle", brep: rectangular.brep, x: 0, y: 0, z: 0, width: 10, depth: 20, height: 10 },
      { id: "rotated-rectangle", brep: rectangular.brep, x: 10, y: 5, z: 0, width: 10, depth: 20, height: 10, rotationZ: Math.PI / 2 },
    ],
    volumeToleranceMm3: 0.1,
    distanceToleranceMm: 0.001,
  });
  expect(rotated.type).toBe("occt-interference-result");
  expect(rotated.pairDiagnostics[0].kind).toBe("volume-interference");
  expect(Math.abs(rotated.pairDiagnostics[0].overlapVolumeMm3 - 500)).toBeLessThan(0.01);
});
