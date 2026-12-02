# 10. Real-Time Live Telemetry Stream (`LiveTelemetryChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_LINE + SpscTelemetryQueue</span>
  <span class="cp-pill">1 kHz–10 kHz+ Zero-GC Streaming</span>
</div>

![Real-Time Live Telemetry Stream](/showcase/live_telemetry.png)

`LiveTelemetryChart` pairs `LineChart` in `CpChartScaleMode.LIVE_SLIDING` mode with a lock-free C++23 Single-Producer Single-Consumer (`SpscTelemetryQueue`) buffer in WebAssembly linear memory. High-rate producers (WebSockets, WebSerial, WebAudio, timers) push `(x, y)` samples via `pushSample()` or `pushBatch()`, and `ChartCanvasHost` drains them right before each `requestAnimationFrame` paint via `onBeforeRender: () => chart.flushQueue(4096)`.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest live-telemetry-demo --template react-ts
cd live-telemetry-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

Create `src/lib/chartplus.ts` and `src/components/EcgLiveTelemetryChart.tsx` so your folder looks like this:

```text
live-telemetry-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── EcgLiveTelemetryChart.tsx
```

---

## Step 2: Add Every File (Copy & Paste Ready)

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: live-telemetry-demo/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling
//          so its .wasm binary URL resolves cleanly in dev and production builds.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    optimizeDeps: {
        exclude: ["chartplusjs"],
    },
});
```

### 2. `src/vite-env.d.ts`

```ts
// File: src/vite-env.d.ts
// Directory: live-telemetry-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: live-telemetry-demo/src/lib/
// Purpose: Loads and caches the ChartplusJS WebAssembly runtime once for the entire app.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/EcgLiveTelemetryChart.tsx`

```tsx
// File: src/components/EcgLiveTelemetryChart.tsx
// Directory: live-telemetry-demo/src/components/
// Purpose: Streams a synthetic 1,000 Hz ECG waveform through LiveTelemetryChart's
//          lock-free C++23 SPSC queue onto a 60 FPS sliding 6-second window, with
//          Pause / Resume and Reset Y-Envelope controls.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpChartScaleMode,
    CpDecimationAlgorithm,
    CpLineSeriesMode,
    CpLiveWindowMode,
    CpThemePreset,
    hexToRgba,
    LiveTelemetryChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

// Synthetic Lead-II P-QRS-T cardiac waveform (period = 0.85s ≈ 70.6 BPM)
function synthesizeEcgMillivolts(tSeconds: number): number {
    const phase = (tSeconds % 0.85) / 0.85;
    const gauss = (center: number, width: number, amp: number) =>
        amp * Math.exp(-0.5 * ((phase - center) / width) ** 2);

    return (
        gauss(0.18, 0.035, 0.18) + // P wave
        gauss(0.34, 0.012, -0.22) + // Q dip
        gauss(0.37, 0.014, 1.35) + // R spike
        gauss(0.40, 0.015, -0.32) + // S trough
        gauss(0.62, 0.055, 0.30) + // T wave
        0.02 * Math.sin(2 * Math.PI * 50 * tSeconds) // subtle 50 Hz sensor hum
    );
}

export function EcgLiveTelemetryChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<LiveTelemetryChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);
    const pausedRef = useRef(false);

    const [paused, setPaused] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            // 1. Create a LiveTelemetryChart with a 16,384-sample lock-free SPSC queue
            const chart = new LiveTelemetryChart(
                runtime,
                {
                    title: "1,000 Hz Real-Time Cardiac Telemetry (SPSC Queue)",
                    subtitle: "6-Second Sliding X-Window • Min-Max Spike Preservation • Zero GC",
                    xAxisTitle: "Stream Time (s)",
                    yAxisTitle: "Potential (mV)",
                    themePreset: CpThemePreset.TERMINAL_AMBER,
                    scaleMode: CpChartScaleMode.LIVE_SLIDING,
                    liveStreamConfig: {
                        windowMode: CpLiveWindowMode.SLIDING_DURATION,
                        windowDuration: 6.0,
                        yHeadroomRatio: 0.12,
                        includeZeroOrigin: true,
                        adaptiveGridDensity: true,
                    },
                },
                {
                    name: "Lead II ECG (1 kHz)",
                    color: hexToRgba("#38bdf8"),
                    mode: CpLineSeriesMode.LINE_ONLY,
                    // MIN_MAX decimation guarantees narrow 14ms R-wave spikes are never skipped!
                    decimation: CpDecimationAlgorithm.MIN_MAX,
                    maxRenderPoints: 1600,
                    maxRetainedSamples: 16384,
                    lineWidth: 2.0,
                },
                16384,
            );

            // 2. Pre-fill 2 seconds (2,000 samples) so the chart starts immediately populated
            let simTime = 0;
            const dt = 0.001; // 1,000 Hz (1 ms step)
            for (let i = 0; i < 2000; i++) {
                chart.pushSample(simTime, synthesizeEcgMillivolts(simTime));
                simTime += dt;
            }

            // 3. Simulate a 1,000 Hz hardware sensor pushing 16 samples every 16 ms
            const producerTimer = window.setInterval(() => {
                if (pausedRef.current) return;
                for (let i = 0; i < 16; i++) {
                    chart.pushSample(simTime, synthesizeEcgMillivolts(simTime));
                    simTime += dt;
                }
            }, 16);

            // 4. Bind ChartCanvasHost and drain the SPSC queue right before every 60 FPS paint
            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onBeforeRender: () => {
                    chart.flushQueue(4096);
                },
            });
            host.startLiveLoop();

            chartRef.current = chart;
            hostRef.current = host;

            cleanup = () => {
                window.clearInterval(producerTimer);
                host.stopLiveLoop();
                chartRef.current = null;
                hostRef.current = null;
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    const handleTogglePause = () => {
        const host = hostRef.current;
        if (!host) return;

        const nextPaused = !paused;
        pausedRef.current = nextPaused;
        setPaused(nextPaused);

        if (nextPaused) {
            host.stopLiveLoop();
        } else {
            host.startLiveLoop();
        }
    };

    const handleResetYEnvelope = () => {
        chartRef.current?.resetLiveSessionYBounds();
        hostRef.current?.requestRender();
    };

    return (
        <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                <button
                    type="button"
                    onClick={handleTogglePause}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    {paused ? "▶ Resume 1 kHz Stream" : "⏸ Pause Stream (Inspect with Crosshair)"}
                </button>
                <button
                    type="button"
                    onClick={handleResetYEnvelope}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Reset Session Y-Axis Envelope
                </button>
            </div>

            <canvas
                ref={canvasRef}
                style={{ width: "100%", height: 500, display: "block", borderRadius: 12 }}
            />
        </div>
    );
}
```

### 5. `src/App.tsx`

```tsx
// File: src/App.tsx
// Directory: live-telemetry-demo/src/
// Purpose: Root React component mounting the EcgLiveTelemetryChart demo.

import { EcgLiveTelemetryChart } from "./components/EcgLiveTelemetryChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>10. Real-Time Live Telemetry Stream</h1>
            <EcgLiveTelemetryChart />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```

Watch the 1,000 Hz waveform scroll smoothly at 60 FPS. Click **Pause Stream** and move your mouse across the waveform to inspect individual sub-millisecond R-wave peaks with the C++ nearest-point hover crosshair!

---

## `LiveStreamConfig` & `LiveTelemetryChart` Reference

| Property / Method | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `windowMode` | `CpLiveWindowMode \| "duration" \| "samples"` | `"duration"` | Slides X-axis by time span (`windowDuration`) or sample count (`windowSampleCount`). |
| `windowDuration` | `number` | `10.0` | Visible X-axis span in data units when `windowMode` is `"duration"`. |
| `windowSampleCount` | `number` | `1000` | Visible sample count when `windowMode` is `"samples"`. |
| `yHeadroomRatio` | `number` | `0.10` | Top/bottom Y-axis breathing room above/below the live session envelope. |
| `adaptiveGridDensity` | `boolean` | `true` | Automatically coarsens ticks on compact viewports so labels never collide. |
| `chart.pushSample(x, y)` | `(x: number, y: number) => boolean` | — | Wait-free O(1) push into the underlying `SpscTelemetryQueue`. |
| `chart.pushBatch(points)` | `(points: Point2DInput) => number` | — | Bulk-pushes a `Float64Array` or `DataPoint2D[]` batch into WASM memory. |
| `chart.flushQueue(maxBatch?)` | `(maxBatch?: number) => number` | `4096` | Drains queued samples into the C++ ring buffer before frame compilation. |
