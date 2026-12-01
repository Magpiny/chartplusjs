# Zero-GC WASM Architecture

`chartplusjs` avoids per-frame JavaScript heap allocations through three core mechanisms:

## 1. Runtime ABI Introspection (`_CpWasmGetLayoutTable`)

On startup, `loadChartplus()` queries `_CpWasmGetLayoutTableLength()` and `_CpWasmGetLayoutTable()` once to read exact `sizeof(...)` and `offsetof(...)` values from the compiled C++23 binary into a `Uint32Array`. Every TypeScript wrapper writes directly to those verified offsets—eliminating fragile hardcoded struct strides.

## 2. Bump-Allocated `ScratchArena`

Passing strings, `Float64Array` series buffers, or option structs across the C ABI avoids per-call `malloc`/`free` churn:

- `runtime.withScratch((arena) => ...)` saves the arena cursor, bump-allocates 8-byte-aligned blocks inside a pre-allocated WASM buffer, invokes the C FFI function, and restores the cursor in `O(1)` time.
- If a single large dataset exceeds the current scratch capacity, the arena grows automatically and frees retired buffers safely once the outermost scratch frame finishes.

## 3. Binary `FrameList` Draw Command Stream

Calling `chart.buildFrame(viewport, frameList)` (or `chart.renderFrame(frameList, viewport)`) executes layout, axis tick generation, LTTB/Min-Max decimation, and 3D depth sorting inside C++23, writing flat `CpDrawCommand` records, vertex coordinates, and UTF-8 strings into contiguous WASM buffers. `Canvas2DRenderer` reads those buffers zero-copy via `DataView` over `HEAPU8`.
