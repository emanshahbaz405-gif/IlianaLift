/**
 * Single pinned delivery location for the active OCCT CAD worker.
 *
 * The worker currently imports occt-wasm 5.27.0 from jsDelivr. Keep this
 * URL centralized until the paired JS glue and WASM are self-hosted.
 * Do not change the pin independently of the worker source revision.
 */
export const OCCT_CAD_WORKER_URL =
  "https://cdn.jsdelivr.net/gh/emanshahbaz405-gif/IlianaLift@6809dd07325f38688a6c3f1e2845ac476aff75a8/floot-app/workers/occt-cad-worker.js";

/**
 * IFC import worker is pinned separately until its web-ifc runtime assets
 * are moved to first-party hosting.
 */
export const IFC_IMPORT_WORKER_URL =
  "https://cdn.jsdelivr.net/gh/emanshahbaz405-gif/IlianaLift@544579869889a5410a399157ce0466bf623696c0/floot-app/workers/ifc-import-worker.js";
