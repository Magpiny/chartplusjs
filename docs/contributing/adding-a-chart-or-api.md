# Adding a New Chart or C ABI Function

Follow this 7-step checklist whenever exposing a new C++23 kernel or FFI function in `chartplusjs` so ABI layout safety, TypeScript types, and cross-runtime tests stay 100% synchronized.

---

## Step 1 — Export the C Symbol (`chartplus` Core)

1. Declare the `CP_API ... CP_CALL CpChartFoo...` function and POD structs in `include/chartplus/ffi/` and implement it in `src/ffi/` inside `guard_ffi_call(...)` so no C++ exception ever crosses `extern "C"`.
2. Add the underscore-prefixed symbol (`_CpChartFooCreate`, etc.) to `bindings/js/wasm/exported_functions.txt`.

## Step 2 — Append Struct Sizes & Offsets to `kWasmLayoutTable`

In `bindings/js/wasm/cp_wasm_bridge.cpp`:
1. Append `sizeof(CpFooOptions)` and `offsetof(CpFooOptions, m_field)` entries **at the end** of `kWasmLayoutTable` (never reorder existing indices without bumping `STRUCT_ABI_REVISION`).
2. Rebuild `chartplus_wasm` and run `npm run sync:wasm -- --local ...` in `chartplusjs`.

## Step 3 — Mirror `LayoutIdx` & `ChartplusWasmExports`

In `chartplusjs`:
1. Append matching `const enum` entries in `src/abi/layout-indices.ts`.
2. Add the exact wasm32 function signature to `ChartplusWasmExports` in `src/abi/exports.ts`.

## Step 4 — Define Public TypeScript Types & Marshaling

1. Add user-facing interfaces (accepting both `Cp*` enums and string literal unions) in `src/types/series.ts` (or `src/types/chart_config.ts`).
2. Add a layout-driven writer in `src/charts/marshaling.ts`:
   - Zero-allocate `L[LayoutIdx.SIZE_FOO_OPTS]!` bytes on `ScratchArena`.
   - Perform all `arena.writeUtf8()` / `arena.writeFloat64Array()` calls **before** caching `rt.exports.HEAP*` views.
   - Normalize string union inputs to `Cp*` integer enum values.

## Step 5 — Implement the Chart Class & Barrel Export

1. Create `src/charts/chart_foo.ts` extending `ChartBase` (`allocHandle(...)` in `constructor`, fluent `this` returns on mutators).
2. Re-export the class from `src/charts/index.ts` (which flows automatically through `src/index.ts`).

## Step 6 — Add Vitest ABI & Frame Verification

In `tests/abi_layout.test.ts`:
1. Assert the new `LayoutIdx` sizes/offsets are non-zero and properly aligned.
2. Construct the chart with `using chart = new FooChart(runtime, ...)`, populate sample data, call `chart.buildFrame({ width: 800, height: 450 })`, and assert `commandCount > 0`.

## Step 7 — Add a Demo Module & Documentation Page

1. Add a self-contained example in `demo/charts/` and register it in `demo/main.ts`.
2. Capture a showcase screenshot into `demo/showcase/` and `docs/public/showcase/`, and add a guide page under `docs/charts/` + sidebar entry in `docs/.vitepress/config.ts`.
