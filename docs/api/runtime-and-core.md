# Runtime, FrameList & Host API

## WASM Initialization

### `loadChartplus(options?: LoadChartplusOptions): Promise<ChartplusRuntime>`
Instantiates a fresh `ChartplusRuntime` backed by an isolated Emscripten WASM linear memory instance (ideal for Web Workers or isolated test suites).

### `initChartplus(options?: LoadChartplusOptions): Promise<ChartplusRuntime>`
Returns a cached singleton `Promise<ChartplusRuntime>` across the current JS realm so components can call `await initChartplus()` repeatedly without re-instantiating WASM.

```ts
export interface LoadChartplusOptions {
    wasmBinary?: Uint8Array;
    wasmUrl?: string;
    locateFile?: (path: string, prefix: string) => string;
    instantiateWasm?: (
        imports: WebAssembly.Imports,
        receiveInstance: (instance: WebAssembly.Instance, module?: WebAssembly.Module) => void,
    ) => Record<string, unknown> | void;
    factory?: EmscriptenModuleFactory;
}
```

---

## `ChartplusRuntime`

Owns the Emscripten module exports, 190-slot runtime struct layout table (`layout`), bump-allocated `ScratchArena`, and C ABI status validator.

| Member | Type / Signature | Description |
| :--- | :--- | :--- |
| `abiVersion` | `Readonly<AbiVersion>` | `{ major, minor, patch, structAbi }` read from C++23 at startup. |
| `versionString` | `string` | Semantic version string (e.g. `"0.1.0"`). |
| `layout` | `Readonly<Uint32Array>` | 190-entry `sizeof`/`offsetof` table indexed by `LayoutIdx`. |
| `getAbiVersion()` | `() => AbiVersion` | Returns a copy of `abiVersion`. |
| `getDefaultMargins()` | `() => Required<Margins>` | Queries C++ `CpDefaultMargins()` (`{ left: 56, right: 20, top: 24, bottom: 40 }`). |
| `resolveViewport(vp)` | `(vp: Viewport) => ResolvedViewport` | Applies default margins and clamps plot dimensions safely above `16px`. |
| `withScratch(fn)` | `<T>(fn: (arena: ScratchArena) => T) => T` | Executes `fn` inside a nested-safe bump-allocated WASM scratch frame. |
| `dispose()` / `destroy()` | `() => void` | Releases the runtime's native `ScratchArena` (also implements `[Symbol.dispose]`). |

---

## `ChartBase`

Abstract base class inherited by all 10 chart classes (`implements Disposable`).

| Method / Getter | Signature | Description |
| :--- | :--- | :--- |
| `chartType` / `getType()` | `CpChartType` | Queries `CpChartGetType` on the native polymorphic handle. |
| `setConfig(config)` | `(config: ChartConfig) => this` | Replaces titles, theme, 2D/3D settings, axes, and live window config. |
| `setHoverOverlay(ov)` | `(ov: HoverOverlay) => this` | Enables native C++ crosshair lines and optional readout pill. |
| `clearHoverOverlay()` | `() => this` | Hides the active hover crosshair. |
| `computeLegendItems(vp)` | `(vp: Viewport) => LegendItemInfo[]` | Returns responsive wrapped legend swatch & hit-test rectangles. |
| `buildFrame(vp, fl?)` | `(vp: Viewport, fl?: FrameList) => FrameList` | Compiles a complete `FrameList` for `vp`. |
| `renderFrame(fl, vp)` | `(fl: FrameList, vp: Viewport) => void` | Compiles draw commands into caller-owned `fl`. |
| `attachInteractiveCanvas(c, opts?)` | `(canvas: HTMLCanvasElement, opts?: InteractiveCanvasOptions) => InteractiveCanvasHandle` | Lightweight canvas attachment helper. |
| `clearData()` | `() => this` | Clears all series, slices, samples, or matrix cells. |
| `dispose()` / `destroy()` | `() => void` | Destroys the native `CpChartHandle` and any owned `FrameList`. |

---

## `FrameList`

Reusable zero-allocation C++23 draw command, vertex, and UTF-8 string arena (`implements Disposable`).

```ts
export interface FrameBufferView {
    commandsPtr: number;
    commandCount: number;
    pointArenaPtr: number;
    pointCount: number;
    textArenaPtr: number;
    textByteLength: number;
    frameIndex: number;
}
```

- `new FrameList(runtime, initialViewport?)`
- `reserve(commandCapacity, pointCapacity, textCapacity): this`
- `reset(viewport): this`
- `getBufferView(): FrameBufferView`
- `commandStrideBytes: number`
- `dispose()` / `destroy()` / `[Symbol.dispose]()`

---

## `Canvas2DRenderer` & `ChartCanvasHost`

### `Canvas2DRenderer`
- `syncCanvasSize(canvas: HTMLCanvasElement | OffscreenCanvas, explicitDpr?): { width: number; height: number }`
- `renderFrameList(canvas: HTMLCanvasElement | OffscreenCanvas, frameList: FrameList, cssWidth?, cssHeight?, explicitDpr?): void`
- `renderToContext(ctx: Canvas2DContext, frameList: FrameList, width: number, height: number, dpr?: number): void`

### `ChartCanvasHost`
- `new ChartCanvasHost(canvas: HTMLCanvasElement, chart: ChartBase, options?: ChartCanvasHostOptions)`
- `requestRender(): void` / `renderNow(): void`
- `startLiveLoop(): void` / `stopLiveLoop(): void`
- `dispose(): void` / `[Symbol.dispose](): void`

---

## `ChartplusError`

Thrown whenever a C ABI call returns a non-`CP_STATUS_OK` status code:

```ts
export class ChartplusError extends Error {
    public readonly status: CpStatus;
    public readonly statusName: string; // e.g. "CP_STATUS_NON_FINITE_DATA"
    public readonly context: string;    // e.g. "CpChartLineAddSeries"
    public readonly detail: string;     // Thread-local C++ diagnostic string
}
```
