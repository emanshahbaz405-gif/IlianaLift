import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import styles from "./__dev.occt-prototype.module.css";

const WORKER_URL = "https://cdn.jsdelivr.net/gh/emanshahbaz405-gif/IlianaLift@0e6dab8805b8520f95042affb5a477728634994c/floot-app/workers/occt-poc-worker.js";

type PocResult = {
  type: "geometry-poc-result";
  valid: boolean;
  volumeMm3: number;
  expectedVolumeMm3: number;
  volumeErrorMm3: number;
  triangleCount: number;
  vertexCount: number;
  stepBytes: number;
  stepHeader: string;
  elapsedMs: number;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
};

export default function OcctPrototypePage() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerBlobUrlRef = useRef<string | null>(null);
  const [status, setStatus] = useState("idle");
  const [stage, setStage] = useState("برای شروع، اجرای نمونه را انتخاب کنید.");
  const [error, setError] = useState("");
  const [result, setResult] = useState<PocResult | null>(null);

  const stopWorker = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    if (workerBlobUrlRef.current) URL.revokeObjectURL(workerBlobUrlRef.current);
    workerBlobUrlRef.current = null;
  }, []);

  const runPoc = useCallback(async () => {
    stopWorker();
    setResult(null);
    setError("");
    setStatus("running");
    setStage("دریافت Worker آزمایشی از مخزن اصلی…");

    try {
      const response = await fetch(WORKER_URL);
      if (!response.ok) throw new Error(`Worker download failed: HTTP ${response.status}`);
      const source = await response.text();
      const blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
      workerBlobUrlRef.current = blobUrl;
      const worker = new Worker(blobUrl, { type: "module" });
      workerRef.current = worker;

      worker.onmessage = (event: MessageEvent) => {
        const data = event.data;
        if (data?.type === "geometry-poc-stage") {
          setStage(`${data.stage} · ${data.elapsedMs} ms`);
          return;
        }
        if (data?.type === "geometry-poc-result") {
          setResult(data as PocResult);
          setStage("هندسه ساخته، اعتبارسنجی و مش‌بندی شد؛ خروجی STEP نیز تولید شد.");
          setStatus("success");
          stopWorker();
          return;
        }
        if (data?.type === "geometry-poc-error") {
          setError(data.message || "خطای نامشخص در هسته OCCT");
          setStatus("error");
          setStage("اجرای نمونه با خطا متوقف شد.");
          stopWorker();
        }
      };

      worker.onerror = (event: ErrorEvent) => {
        setError(event.message || "خطا در اجرای Worker");
        setStatus("error");
        setStage("Worker نتوانست اجرا شود.");
        stopWorker();
      };

      worker.postMessage({ type: "run-geometry-poc" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setStatus("error");
      setStage("آماده‌سازی نمونه اولیه ناموفق بود.");
      stopWorker();
    }
  }, [stopWorker]);

  useEffect(() => {
    runPoc();
    return () => stopWorker();
  }, [runPoc, stopWorker]);

  useEffect(() => {
    const host = viewportRef.current;
    if (!host || !result) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#101923");
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
    camera.position.set(34, 36, 48);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.replaceChildren(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(result.positions, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(result.normals, 3));
    geometry.setIndex(new THREE.BufferAttribute(result.indices, 1));
    geometry.computeBoundingSphere();

    const group = new THREE.Group();
    group.position.set(-5, -10, -15);
    const solid = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0x4f9bd8, metalness: 0.18, roughness: 0.38, side: THREE.DoubleSide })
    );
    group.add(solid);
    const edgeGeometry = new THREE.EdgesGeometry(geometry);
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xc7e6ff });
    group.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));
    scene.add(group);
    scene.add(new THREE.HemisphereLight(0xdcecff, 0x263443, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(30, 45, 50);
    scene.add(keyLight);

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 280);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let animation = 0;
    const render = () => {
      group.rotation.z += 0.0025;
      renderer.render(scene, camera);
      animation = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      geometry.dispose();
      edgeGeometry.dispose();
      edgeMaterial.dispose();
      solid.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [result]);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>ILIANA LIFT · CAD KERNEL EXPERIMENT</p>
          <h1>نمونه اولیه اتصال OCCT</h1>
          <p className={styles.subtitle}>آزمایش مستقل هسته هندسی؛ بدون تغییر یا جایگزینی CAD فعلی</p>
        </div>
        <button className={styles.runButton} onClick={runPoc} disabled={status === "running"}>
          {status === "running" ? "در حال اجرا…" : "اجرای مجدد نمونه"}
        </button>
      </header>

      <section className={styles.notice}>
        این صفحه فقط برای ارزیابی فنی است و در نسخه Production منتشر نمی‌شود. هندسه آزمایشی شامل یک مکعب و یک عملیات Boolean Cut است.
      </section>

      <section className={styles.workspace}>
        <div className={styles.viewport} ref={viewportRef}>
          {!result && <div className={styles.viewportPlaceholder}>{status === "running" ? "در حال راه‌اندازی هسته WebAssembly…" : "پس از اجرای موفق، مدل سه‌بعدی اینجا نمایش داده می‌شود."}</div>}
        </div>
        <aside className={styles.details}>
          <div className={styles.statusLine}>
            <span className={`${styles.statusDot} ${status === "success" ? styles.ok : status === "error" ? styles.bad : ""}`} />
            <strong>{status === "success" ? "نمونه موفق" : status === "error" ? "خطا" : status === "running" ? "در حال پردازش" : "آماده"}</strong>
          </div>
          <p className={styles.stage}>{stage}</p>
          {error && <pre className={styles.error}>{error}</pre>}
          {result && (
            <dl className={styles.metrics}>
              <div><dt>اعتبار B-rep</dt><dd>{result.valid ? "تأیید شد" : "نامعتبر"}</dd></div>
              <div><dt>حجم محاسبه‌شده</dt><dd>{result.volumeMm3.toLocaleString("en-US")} mm³</dd></div>
              <div><dt>حجم مورد انتظار</dt><dd>{result.expectedVolumeMm3.toLocaleString("en-US")} mm³</dd></div>
              <div><dt>اختلاف حجم</dt><dd>{result.volumeErrorMm3.toLocaleString("en-US")} mm³</dd></div>
              <div><dt>تعداد مثلث‌ها</dt><dd>{result.triangleCount}</dd></div>
              <div><dt>تعداد رأس‌ها</dt><dd>{result.vertexCount}</dd></div>
              <div><dt>حجم فایل STEP</dt><dd>{result.stepBytes.toLocaleString("en-US")} bytes</dd></div>
              <div><dt>زمان اجرای هسته</dt><dd>{result.elapsedMs.toLocaleString("en-US")} ms</dd></div>
            </dl>
          )}
          <p className={styles.kernelInfo}>occt-wasm 5.27.0 · OCCT 8.0.1 · WebAssembly</p>
        </aside>
      </section>
    </main>
  );
}
