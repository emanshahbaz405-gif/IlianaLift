# OCCT runtime asset ownership and self-hosting

## Objective

Remove the production CAD kernel's runtime dependency on public CDNs. IlianaLift must control the exact OCCT JavaScript glue, WebAssembly binary, worker source, version, integrity metadata, cache policy and license notices.

## Verified current state (2026-12-11)

- The active CAD worker source is `floot-app/workers/occt-cad-worker.js` (about 21.8 KiB). It is application glue, not the OCCT kernel binary.
- The worker imports `occt-wasm@5.27.0` from jsDelivr's npm CDN and initializes the kernel with a second jsDelivr URL for `occt-wasm.wasm`.
- The active CAD UI fetches a commit-pinned copy of the worker from jsDelivr's GitHub CDN. The pinned worker blob currently matches the file on `main`; it is not a self-hosted delivery path.
- The repository does not contain the compiled OCCT `.wasm` binary or the generated Emscripten JavaScript glue. The small GitHub ZIP therefore does not include the CAD kernel runtime.
- Upstream describes the module as approximately 4.5 MB Brotli-compressed. The actual uncompressed transfer size must be recorded from the exact npm package artifact before production cutover.
- The experimental OCCT page and the IFC import worker also load third-party runtime assets. This document covers the OCCT kernel first; IFC runtime hosting belongs in the broader dependency inventory.

## Target asset layout

The preferred first-party layout, subject to confirmation of Floot's static-file URL mapping, is:

```text
floot-app/static/vendor/occt-wasm/5.27.0/
  occt-wasm.js
  occt-wasm.wasm
  LICENSE-MIT
  LICENSE-APACHE
  LICENSE_LGPL_21.txt
  OCCT_LGPL_EXCEPTION.txt
  LICENSE_RAPIDJSON.txt
  SOURCE.txt
  asset-manifest.json
```

The exact filenames must be taken from the published `occt-wasm@5.27.0` package, not guessed. Preserve the upstream source-location instructions and all notices. Do not copy only the WASM while omitting its matching glue module.

## Required implementation sequence

1. Retrieve the exact npm package tarball for `occt-wasm@5.27.0`; inspect its file list, package metadata, generated JS/WASM pairing, licenses and source references.
2. Record SHA-256, byte size, package version, upstream tag/commit and license identifiers in `asset-manifest.json`.
3. Confirm Floot's static directory-to-public-URL mapping and whether it serves large binary files with correct MIME type, range/cache behavior and same-origin access. Do not infer this mapping from the source directory name.
4. Add the paired glue and WASM assets to first-party hosting. Keep generated binaries out of source-control history if the hosting platform provides a stable, versioned asset store; otherwise evaluate repository size and Git LFS limits before committing them.
5. Update the worker to load the first-party glue module and WASM URL. The upstream API supports an explicit `createModule` plus `wasm` URL when the glue module must be loaded separately; use this only after checking the exact 5.27.0 package API.
6. Centralize the worker and kernel asset URLs so CAD actions, feature recompute and import/export cannot drift to different revisions.
7. Apply the same asset-pair and integrity review to `web-ifc@0.0.71` before claiming IFC import is independent of third-party CDNs. Keep CDN fallback disabled in production. A development-only fallback must be explicit, observable and never silently mask a missing first-party asset.
8. Verify with an authorized build and browser run: same-origin requests only, correct MIME/CORS, CSP, cold-cache and warm-cache loading, interrupted download behavior, Android memory limits, offline failure messaging and representative OCCT operations.
9. Publish the exact license texts, source location and user replacement path required by the LGPL component before public release.

## Compatibility and operational constraints

- The 5.27.0 build requires WebAssembly SIMD, tail calls and WebAssembly exceptions. Older browser engines may not support it; define and test a minimum browser baseline before release.
- The kernel is single-threaded per instance. Keep expensive modeling work in a Worker and avoid creating unbounded kernel instances.
- Treat the JS glue and WASM as one immutable versioned artifact pair. Never update one without the other.
- A self-hosted asset is not considered delivered until the actual hosted URL, response headers, digest and browser initialization have been verified.
- No production URL, Floot configuration, DNS, deployment or runtime behavior was changed as part of this documentation task.

## Current decision

Keep the existing pinned CDN path temporarily so the unvalidated application is not broken. The next implementation gate is to obtain and inspect the exact published package artifact and confirm Floot static hosting. Do not claim CDN independence until the first-party worker, glue and WASM have all been loaded successfully from IlianaLift-controlled hosting.
