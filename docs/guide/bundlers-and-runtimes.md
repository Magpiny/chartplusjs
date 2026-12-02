# Bundlers, Web Workers & Runtimes

`chartplusjs` ships dual **ESM (`dist/index.js`)** and **CommonJS (`dist/index.cjs`)** bundles alongside the compiled WebAssembly binary (`wasm-dist/chartplus_wasm.wasm`).

| Package Subpath | Resolves To | Purpose |
| :--- | :--- | :--- |
| `"chartplusjs"` | `./dist/index.js` / `./dist/index.cjs` | Primary TypeScript & React API |
| `"chartplusjs/wasm"` | `./wasm-dist/chartplus_wasm.wasm` | Explicit `.wasm` binary path for Vite `?url` & CSP |
| `"chartplusjs/wasm-loader"` | `./wasm-dist/chartplus_wasm.js` | Underlying Emscripten module factory |

---

## 1. Standard Vite + React + TypeScript Setup (`pnpm`)

Install with `pnpm`:

```bash
pnpm add chartplusjs
```

Configure `vite.config.ts` and create a reusable singleton loader `src/lib/chartplus.ts`:

```ts
// File: vite.config.ts
// Directory: my-chartplus-app/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling
//          so Vite serves chartplus_wasm.wasm with an accurate asset URL.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    optimizeDeps: {
        exclude: ["chartplusjs"],
    },
});
```

```ts
// File: src/lib/chartplus.ts
// Directory: my-chartplus-app/src/lib/
// Purpose: Singleton helper that loads and caches the C++23 WebAssembly runtime once.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

---

## 2. Offloading Charts to a Web Worker (`OffscreenCanvas` + React + Vite)

For ultra-heavy multi-chart dashboards, you can transfer an `<canvas>` element's control to a **Web Worker** (`canvas.transferControlToOffscreen()`) so data parsing, C++23 geometry math, **and** 2D rasterization happen completely off the main React UI thread.

### Worker File (`src/workers/chart.worker.ts`)

```ts
// File: src/workers/chart.worker.ts
// Directory: my-chartplus-app/src/workers/
// Purpose: Runs inside a dedicated Web Worker, compiling C++23 frames and painting
//          directly onto an OffscreenCanvas without touching the main UI thread.

import wasmUrl from "chartplusjs/wasm?url";
import { Canvas2DRenderer, FrameList, LineChart, loadChartplus } from "chartplusjs";

interface InitWorkerMessage {
    canvas: OffscreenCanvas;
    dpr: number;
}

self.onmessage = async (event: MessageEvent<InitWorkerMessage>) => {
    const { canvas, dpr } = event.data;
    const runtime = await loadChartplus({ wasmUrl });
    const renderer = new Canvas2DRenderer(runtime);
    const frameList = new FrameList(runtime);

    const chart = new LineChart(runtime, {
        title: "Rendered Inside Web Worker (OffscreenCanvas)",
        xAxisTitle: "Sample",
        yAxisTitle: "Amplitude",
    });

    chart.addSeries(
        { name: "Worker Channel", mode: "area", color: "#38bdf8" },
        new Float64Array([0, 10, 1, 28, 2, 19, 3, 36, 4, 31]),
    );

    const cssWidth = Math.floor(canvas.width / dpr);
    const cssHeight = Math.floor(canvas.height / dpr);
    chart.renderFrame(frameList, { width: cssWidth, height: cssHeight });
    renderer.renderFrameList(canvas, frameList, cssWidth, cssHeight, dpr);
};
```

### React Component Spawning the Worker (`src/components/WorkerChart.tsx`)

```tsx
// File: src/components/WorkerChart.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Transfers an HTML <canvas> to OffscreenCanvas and posts it to chart.worker.ts.

import { useEffect, useRef } from "react";
import ChartWorker from "../workers/chart.worker?worker";

export function WorkerChart() {
    const hostRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const container = hostRef.current;
        if (!container) return;

        // Create a fresh <canvas> per mount so React StrictMode never calls transferControlToOffscreen twice
        const canvas = document.createElement("canvas");
        canvas.style.width = "100%";
        canvas.style.height = "460px";
        canvas.style.display = "block";
        container.appendChild(canvas);

        const dpr = window.devicePixelRatio || 1;
        const rect = container.getBoundingClientRect();
        canvas.width = Math.round((rect.width || 800) * dpr);
        canvas.height = Math.round(460 * dpr);

        const offscreen = canvas.transferControlToOffscreen();
        const worker = new ChartWorker();
        worker.postMessage({ canvas: offscreen, dpr }, [offscreen]);

        return () => {
            worker.terminate();
            canvas.remove();
        };
    }, []);

    return <div ref={hostRef} style={{ width: "100%", height: 460 }} />;
}
```

---

## 3. Node.js, Bun & Deno (Headless Server-Side Execution)

In Node.js (`>= 20`), Bun, and Deno (`v2.x`), `loadChartplus()` reads `chartplus_wasm.wasm` directly from the filesystem without requiring `?url`:

```ts
// File: scripts/headless-check.ts
// Directory: my-chartplus-app/scripts/
// Purpose: Demonstrates running chartplusjs headlessly in Node.js, pnpm dlx tsx, Bun, or Deno.

import { LineChart, loadChartplus } from "chartplusjs";

async function main() {
    using runtime = await loadChartplus();
    using chart = new LineChart(runtime, { title: "Headless Batch Report" });

    chart.addSeries({ name: "CPU %" }, new Float64Array([0, 42, 1, 67, 2, 53]));
    using frame = chart.buildFrame({ width: 1200, height: 600 });

    console.log("Generated draw commands:", frame.getBufferView().commandCount);
}

main();
```

---

## 4. Preloaded `wasmBinary` (Air-Gapped & Strict CSP Apps)

If your deployment enforces strict Content Security Policy rules or bundles assets offline, pass raw `.wasm` bytes via `wasmBinary`:

```ts
// File: src/lib/chartplus-offline.ts
// Directory: my-chartplus-app/src/lib/
// Purpose: Loads chartplusjs from a pre-fetched Uint8Array buffer instead of streaming fetch.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export async function getOfflineRuntime(): Promise<ChartplusRuntime> {
    const response = await fetch(wasmUrl);
    const wasmBinary = new Uint8Array(await response.arrayBuffer());
    return initChartplus({ wasmBinary });
}
```
