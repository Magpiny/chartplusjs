# 1. Line & Area Chart (`LineChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_LINE</span>
  <span class="cp-pill">2D & 3D Ribbon</span>
  <span class="cp-pill">LTTB & Min-Max Decimation</span>
</div>

![Line & Area Chart](/showcase/line_area.png)

`LineChart` renders multi-series continuous curves and translucent baseline-filled areas. It automatically decimates dense datasets (such as 25,000+ sensor samples) inside C++23 via **LTTB** or **Min-Max** downsampling, supports cursor hover hit-testing, and toggles series visibility when clicking legend items.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest line-chart-demo --template react-ts
cd line-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

```text
line-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── LineAreaChart.tsx
```

---

## Step 2: Add the Project Files

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: line-chart-demo/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling
//          so the chartplus_wasm.wasm binary URL resolves accurately.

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
// Directory: line-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: line-chart-demo/src/lib/
// Purpose: Loads and caches a single shared ChartplusRuntime WebAssembly instance
//          using Vite's ?url asset import.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/LineAreaChart.tsx`

```tsx
// File: src/components/LineAreaChart.tsx
// Directory: line-chart-demo/src/components/
// Purpose: React + TypeScript component that renders a 2-series Line & Area chart
//          with 25,000 points per series, hover readouts, 2D/3D toggle, and cleanup.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpDecimationAlgorithm,
    CpLineDashStyle,
    CpLineSeriesMode,
    CpRenderDimension,
    CpThemePreset,
    LineChart,
    computeSeriesStats,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function LineAreaChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<LineChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);

    const [is3D, setIs3D] = useState(false);
    const [status, setStatus] = useState("Loading WebAssembly engine...");

    // Mount the C++23 LineChart once when the component mounts
    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new LineChart(runtime, {
                title: "Multi-Series Spectral & Area Response",
                subtitle: "25,000 samples per series decimated via C++23 LTTB",
                xAxisTitle: "Frequency (Hz)",
                yAxisTitle: "Amplitude (dB)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                showGrid: true,
                showLegend: true,
            });

            // Build interleaved [x0, y0, x1, y1, ...] Float64Arrays
            const sampleCount = 25_000;
            const channelA = new Float64Array(sampleCount * 2);
            const channelB = new Float64Array(sampleCount * 2);
            for (let i = 0; i < sampleCount; i++) {
                const x = (i / (sampleCount - 1)) * 100;
                channelA[i * 2] = x;
                channelA[i * 2 + 1] = Math.sin(x * 0.25) * 35 + Math.cos(x * 1.1) * 12 + 50;
                channelB[i * 2] = x;
                channelB[i * 2 + 1] = Math.cos(x * 0.18) * 28 + 38;
            }

            chart.addSeries(
                {
                    name: "Channel A (Area)",
                    color: hexToRgba("#38bdf8"),
                    mode: CpLineSeriesMode.AREA_FILLED,
                    dashStyle: CpLineDashStyle.SOLID,
                    decimation: CpDecimationAlgorithm.LTTB,
                    maxRenderPoints: 1800,
                    lineWidth: 2.2,
                },
                channelA,
            );

            chart.addSeries(
                {
                    name: "Channel B (Reference)",
                    color: hexToRgba("#34d399"),
                    mode: CpLineSeriesMode.LINE_ONLY,
                    dashStyle: CpLineDashStyle.DASHED,
                    decimation: CpDecimationAlgorithm.LTTB,
                    maxRenderPoints: 1800,
                    lineWidth: 2.0,
                },
                channelB,
            );

            const stats = computeSeriesStats(runtime, channelA);
            setStatus(
                `Channel A Mean: ${stats.meanY.toFixed(1)} dB • Hover over curve or click legend items`,
            );

            const host = new ChartCanvasHost(canvasRef.current, chart, {
                hoverCrosshair: true,
                formatHoverReadout: (hit) =>
                    hit
                        ? `${hit.dataPoint.x.toFixed(1)} Hz: ${hit.dataPoint.y.toFixed(2)} dB`
                        : undefined,
                onHover: (hit) => {
                    if (hit) {
                        setStatus(
                            `Hovered Series #${hit.seriesIdx + 1} [sample ${hit.sampleIdx}]: x=${hit.dataPoint.x.toFixed(2)} Hz, y=${hit.dataPoint.y.toFixed(2)} dB`,
                        );
                    }
                },
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });

            chartRef.current = chart;
            hostRef.current = host;

            // Free WASM memory when React unmounts this component
            cleanup = () => {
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

    // Switch between 2D and 3D ribbon projection when button is clicked
    useEffect(() => {
        if (!chartRef.current || !hostRef.current) return;
        chartRef.current.setConfig({
            title: "Multi-Series Spectral & Area Response",
            subtitle: "25,000 samples per series decimated via C++23 LTTB",
            xAxisTitle: "Frequency (Hz)",
            yAxisTitle: "Amplitude (dB)",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 22,
                angleDeg: 32,
            },
        });
        hostRef.current.requestRender();
    }, [is3D]);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
                <button type="button" onClick={() => setIs3D((v) => !v)}>
                    Projection: {is3D ? "3D Ribbon" : "2D Flat"}
                </button>
            </div>
            <canvas
                ref={canvasRef}
                style={{ width: "100%", height: 500, display: "block", borderRadius: 12 }}
            />
            <p style={{ margin: 0, fontSize: 14, color: "#7dd3fc" }}>{status}</p>
        </div>
    );
}
```

### 5. `src/App.tsx`

```tsx
// File: src/App.tsx
// Directory: line-chart-demo/src/
// Purpose: Renders the LineAreaChart component inside the main page layout.

import { LineAreaChart } from "./components/LineAreaChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>1. Line & Area Chart</h1>
            <LineAreaChart />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```

---

## `LineSeriesSpec` Options Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | `""` | Series label shown in the legend header. |
| `color` | `ColorInput` | Theme cyclic | Custom `#hex` or `{ r, g, b, a }` color. |
| `mode` | `CpLineSeriesMode \| "line" \| "area"` | `"line"` | Polyline stroke only or translucent area fill. |
| `dashStyle` | `CpLineDashStyle \| "solid" \| "dashed" \| "dotted"` | `"solid"` | Stroke dash pattern. |
| `lineWidth` | `number` | `0.0` (theme) | Stroke width in CSS pixels. |
| `showMarkers` | `boolean` | `false` | Draws circular markers on rendered vertices. |
| `decimation` | `CpDecimationAlgorithm \| "none" \| "lttb" \| "minmax"` | `"lttb"` | C++23 downsampling strategy when points exceed `maxRenderPoints`. |
| `maxRenderPoints` | `number` | `4000` | Target vertex budget after decimation. |
| `maxRetainedSamples` | `number` | `65536` | Maximum trailing samples kept during live streaming. |
