# Zero-GC WASM Architecture (Contributor Guide)

`chartplusjs` is the TypeScript/WebAssembly frontend for the C++23 [`chartplus`](https://github.com/Magpiny/chartplus) charting kernel. Its architecture is designed around **deterministic latency**, **zero per-frame heap allocations**, and **compile-time/runtime ABI verification**.

---

## Repository Topology

```text
chartplusjs/
├── wasm-dist/                  # Precompiled Emscripten C++23 core + SHA-256 manifest
│   ├── chartplus_wasm.wasm
│   ├── chartplus_wasm.js
│   └── abi-manifest.json
├── src/
│   ├── wasm_module.ts          # Depth-1 loader (identical relative path from src/ and dist/)
│   ├── index.ts                # Public barrel exports
│   ├── abi/
│   │   ├── exports.ts          # Exact wasm32 C ABI TypeScript signatures
│   │   ├── layout-indices.ts   # 190-slot LayoutIdx enum matching cp_wasm_bridge.cpp
│   │   └── scratch-arena.ts    # Nested-safe bump allocator over WASM linear memory
│   ├── core/
│   │   ├── runtime.ts          # ChartplusRuntime, loadChartplus, initChartplus
│   │   ├── error.ts            # CpStatus checking & ChartplusError
│   │   ├── frame-list.ts       # Zero-copy FrameList command/vertex/text views
│   │   ├── chart_base.ts       # Polymorphic CpChartHandle base class
│   │   ├── telemetry-queue.ts  # SpscTelemetryQueue & RingBuffer
│   │   └── decimation.ts       # decimateLttb, decimateMinMax, computeSeriesStats
│   ├── charts/                 # All 10 chart classes + layout-driven marshaling.ts
│   ├── render/                 # Zero-GC DataView Canvas2DRenderer (DOM + OffscreenCanvas)
│   ├── dom/                    # ChartCanvasHost (ResizeObserver, rAF, hit-test, legends)
│   └── types/                  # Public TypeScript interfaces, enums & ambient .d.ts
├── demo/                       # 10-chart Vite showcase workbench
├── tests/                      # Vitest C ABI suite + 5-runtime consumer tarball suite
└── docs/                       # VitePress site (magpiny.github.io/chartplusjs)
```

---

## Three Pillars of Zero-GC Performance

### 1. Runtime Struct Layout Introspection (`kWasmLayoutTable`)
Hardcoding C struct sizes or byte offsets in JavaScript breaks silently whenever C++ fields or compiler alignments change. Instead:
- `cp_wasm_bridge.cpp` evaluates `sizeof(...)` and `offsetof(...)` at C++23 compile time into a `constexpr` 190-entry `uint32_t` array (`kWasmLayoutTable`).
- On startup, `ChartplusRuntime` calls `_CpWasmGetLayoutTableLength()` and `_CpWasmGetLayoutTable()` once and stores the table in `runtime.layout: Readonly<Uint32Array>`.
- Every TypeScript writer in `runtime.ts` and `marshaling.ts` indexes `runtime.layout[LayoutIdx.*]` rather than guessing byte offsets.

### 2. Nested-Safe Bump-Allocated `ScratchArena`
Passing UTF-8 strings, option structs, or `Float64Array` slices into C FFI functions never calls `malloc`/`free` on the hot path:
- `runtime.withScratch((arena) => ...)` records the current arena cursor (`saveOffset()`), aligns allocations inside a pre-allocated WASM heap slab, executes the synchronous C ABI call, and restores the cursor (`restoreOffset()`) in `finally`.
- **Memory-growth safety rule:** Calling `arena.alloc()` on a very large dataset may grow Emscripten's `WebAssembly.Memory`, detaching previous `HEAPU8`/`HEAPF64` views. Always finish all `arena.writeUtf8()` / `arena.writeFloat64Array()` allocations **before** caching `rt.exports.HEAP*` typed array references!

### 3. Binary `FrameList` Command Stream
C++23 decouples chart math from pixel rasterization:
- `CpChartBuildFrame` computes nice axis ticks, LTTB/Min-Max decimation, 3D oblique extrusion, painter's depth sorting, and responsive wrapped legends, writing into three contiguous `std::vector` arenas owned by `CpFrameListHandle`:
  1. `CpDrawCommand[]` (tagged union records)
  2. `CpScreenPoint[]` (shared polyline/polygon vertex arena)
  3. `char[]` (shared UTF-8 label arena)
- `Canvas2DRenderer` reads those pointers directly out of `HEAPU8.buffer` via a single `DataView` and `TextDecoder`—zero intermediate JS objects per command.

---

## Depth-1 WASM Module Resolution (`src/wasm_module.ts`)

`src/wasm_module.ts` lives at depth 1 inside `src/` and imports `"../wasm-dist/chartplus_wasm.js"`, which `tsup.config.ts` marks `external`. Because `src/wasm_module.ts` and compiled `dist/index.js` / `dist/index.cjs` sit at the **exact same directory depth** relative to `wasm-dist/`, the relative import `"../wasm-dist/chartplus_wasm.js"` resolves identically during unbundled Vitest/tsc runs and inside published npm tarballs across Node ESM, Node CJS, Bun, Deno, and Vite.
