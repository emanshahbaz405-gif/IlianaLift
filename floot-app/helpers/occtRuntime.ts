/**
 * Single pinned delivery location for the active OCCT CAD worker.
 *
 * The worker currently imports occt-wasm 5.27.0 from jsDelivr. Keep this
 * URL centralized until the paired JS glue and WASM are self-hosted.
 * Do not change the pin independently of the worker source revision.
 */
export const OCCT_CAD_WORKER_URL =
  "https://cdn.jsdelivr.net/gh/emanshahbaz405-gif/IlianaLift@af7f4feb879b01bd056edbab1a6b06ea3bd4221b/floot-app/workers/occt-cad-worker.js";
