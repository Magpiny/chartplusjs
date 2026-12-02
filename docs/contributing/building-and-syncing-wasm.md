# Building & Syncing C++23 WASM

The WebAssembly binary (`wasm-dist/chartplus_wasm.wasm`) and Emscripten loader (`wasm-dist/chartplus_wasm.js`) are compiled from the C++23 [`Magpiny/chartplus`](https://github.com/Magpiny/chartplus) repository (`bindings/js/`).

---

## Prerequisites

- **CMake** `>= 3.25` (root C++ build uses `>= 4.2` or Ninja)
- **Emscripten SDK (`emsdk`)** `>= 4.0.4` (`emcmake`, `emcc` on `PATH`)
- **Boost headers** (`libboost-dev`, isolated via symlink in CMake so host `/usr/include` glibc headers never pollute Emscripten's `libc++` sysroot)
- **Node.js** `>= 20.0.0`

---

## Local C++23 → WASM Build Workflow

1. Build the `chartplus_wasm` target inside the C++ core repository:

```bash
cd /path/to/chartplus
emcmake cmake -S . -B build/wasm \
  -DCMAKE_BUILD_TYPE=Release \
  -DCHARTPLUS_BUILD_WASM=ON \
  -DCHARTPLUS_BUILD_WX=OFF \
  -DCHARTPLUS_BUILD_FFI=OFF \
  -DCHARTPLUS_BUILD_TESTS=OFF \
  -DCHARTPLUS_BUILD_EXAMPLES=OFF

cmake --build build/wasm --target chartplus_wasm -j$(nproc)
```

This emits `bindings/js/wasm-dist/chartplus_wasm.wasm` and `bindings/js/wasm-dist/chartplus_wasm.js`.

2. Sync the freshly compiled artifacts into `chartplusjs` (computes SHA-256 hashes and updates `wasm-dist/abi-manifest.json`):

```bash
cd /path/to/chartplusjs
npm run sync:wasm -- --local /path/to/chartplus/bindings/js/wasm-dist
```

3. Or pull the latest CI-built release bundle from `Magpiny/chartplus`:

```bash
npm run sync:wasm -- --tag wasm-latest
```

---

## Critical `wasm32` C ABI Rules for Contributors

Clang's `wasm32-unknown-emscripten` target follows strict C ABI calling conventions that differ from naive JavaScript assumptions:

### 1. Multi-Field Structs Passed by Value Become `i32` Pointers!
Any C function taking a multi-field struct by value (`CpViewport`, `CpDataPoint2D`, `CpScreenPoint`) compiles to a **32-bit `i32` pointer** in WASM—**never** flattened `f64` scalar parameters:

```c
// C header:
CpStatus CpChartBuildFrame(CpChartHandle chart, CpViewport viewport, CpFrameListHandle out);

// Actual wasm32 signature:
// (chart: i32, viewportPtr: i32, outFrameList: i32) -> CpStatus: i32
```

Always allocate the struct on `ScratchArena` (`arena.writeViewport(vp)` / `arena.writePoint2D(pt)`) and pass the `i32` pointer.

### 2. Struct Returns Use Explicit Out-Pointer Helpers (`CpWasm*`)
C functions that return structs by value (`CpGetAbiVersion`, `CpDefaultMargins`, `CpDefaultChartConfig`, `CpHeatmapSamplePalette`) use hidden `sret` first-argument conventions in `wasm32`. Prefer the explicit `CpWasm*` bridge wrappers in `bindings/js/wasm/cp_wasm_bridge.cpp`:
- `_CpWasmGetAbiVersion(outPtr)`
- `_CpWasmDefaultMargins(outPtr)`
- `_CpWasmDefaultChartConfig(outPtr)`
- `_CpWasmHeatmapSamplePalette(palette, normalizedT, outColorPtr)`

### 3. Emscripten Linker Flags (`bindings/js/CMakeLists.txt`)
When editing `bindings/js/CMakeLists.txt` in `chartplus`, preserve these required flags:
- `-sSTRICT=1 -sMODULARIZE=1 -sEXPORT_ES6=1`
- `-sENVIRONMENT=web,worker,node` (enables Browser, Web Worker, Node, and Bun)
- `-sINCOMING_MODULE_JS_API=wasmBinary,locateFile,instantiateWasm` (**mandatory** under `-sSTRICT=1` so Vite `?url`, Deno `wasmBinary`, and custom CSP loaders are honored!)
- `-sEXPORTED_FUNCTIONS=@.../exported_functions.txt`
