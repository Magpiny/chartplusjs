# 2. Scatter Cluster Plot (`ScatterChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_SCATTER</span>
  <span class="cp-pill">2D Point Cloud & 3D Drop-Stems</span>
</div>

![Scatter Cluster Chart](/showcase/cluster.png)

`ScatterChart` renders multi-cluster 2D point clouds and isometric 3D spatial projections. In `"3d"` mode (`CpRenderDimension.DIM_3D`), setting `showDropStemsIn3d: true` draws vertical anchor stems down to the 3D floor plane so spatial clusters are easy to read.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest scatter-chart-demo --template react-ts
cd scatter-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

```text
scatter-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── ScatterClusterChart.tsx
```

---

## Step 2: Add the Project Files

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: scatter-chart-demo/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling
//          so Vite serves chartplus_wasm.wasm cleanly.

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
// Directory: scatter-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: scatter-chart-demo/src/lib/
// Purpose: Singleton WebAssembly loader shared across React components.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/ScatterClusterChart.tsx`

```tsx
// File: src/components/ScatterClusterChart.tsx
// Directory: scatter-chart-demo/src/components/
// Purpose: React + TypeScript component rendering 3 spatial point clusters in 2D or 3D
//          with floor drop-stems and clickable legend visibility toggles.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpDecimationAlgorithm,
    CpRenderDimension,
    CpThemePreset,
    ScatterChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

function generateCluster(cx: number, cy: number, spread: number, count: number): Float64Array {
    const pts = new Float64Array(count * 2);
    for (let i = 0; i < count; i++) {
        const angle = (i * 2.399963) % (Math.PI * 2);
        const r = Math.sqrt((i + 0.5) / count) * spread;
        pts[i * 2] = cx + Math.cos(angle) * r;
        pts[i * 2 + 1] = cy + Math.sin(angle) * r;
    }
    return pts;
}

export function ScatterClusterChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<ScatterChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);
    const [is3D, setIs3D] = useState(true);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ScatterChart(runtime, {
                title: "Cluster Separation Telemetry",
                subtitle: "2D Point Cloud & 3D Floor Drop-Stem Projection",
                xAxisTitle: "Feature X",
                yAxisTitle: "Feature Y",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                projection3d: {
                    dimension: CpRenderDimension.DIM_3D,
                    depthPixels: 22,
                    angleDeg: 32,
                },
            });

            chart.addSeries(
                {
                    name: "Cluster Alpha",
                    color: hexToRgba("#38bdf8"),
                    pointRadius: 4.5,
                    fillAlpha: 215,
                    showDropStemsIn3d: true,
                    decimation: CpDecimationAlgorithm.NONE,
                },
                generateCluster(28, 66, 15, 220),
            );

            chart.addSeries(
                {
                    name: "Cluster Beta",
                    color: hexToRgba("#f472b6"),
                    pointRadius: 4.5,
                    fillAlpha: 215,
                    showDropStemsIn3d: true,
                },
                generateCluster(72, 34, 16, 220),
            );

            chart.addSeries(
                {
                    name: "Cluster Gamma",
                    color: hexToRgba("#34d399"),
                    pointRadius: 4.2,
                    fillAlpha: 210,
                    showDropStemsIn3d: true,
                },
                generateCluster(52, 74, 11, 140),
            );

            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });

            chartRef.current = chart;
            hostRef.current = host;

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

    useEffect(() => {
        if (!chartRef.current || !hostRef.current) return;
        chartRef.current.setConfig({
            title: "Cluster Separation Telemetry",
            subtitle: "2D Point Cloud & 3D Floor Drop-Stem Projection",
            xAxisTitle: "Feature X",
            yAxisTitle: "Feature Y",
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
                    Projection: {is3D ? "3D Drop-Stems" : "2D Flat"}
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
// Directory: scatter-chart-demo/src/
// Purpose: Root application shell mounting the ScatterClusterChart component.

import { ScatterClusterChart } from "./components/ScatterClusterChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>2. Scatter Cluster Plot</h1>
            <ScatterClusterChart />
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

## `ScatterSeriesSpec` Options Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | `""` | Cluster / series legend label. |
| `color` | `ColorInput` | Theme cyclic | Marker border & fill base color. |
| `pointRadius` | `number` | `4.0` | Marker radius in CSS pixels. |
| `fillAlpha` | `number` | `210` | Interior fill opacity `[0, 255]`. |
| `showDropStemsIn3d` | `boolean` | `true` | Draws vertical stems to the floor plane in 3D mode. |
| `decimation` | `CpDecimationAlgorithm \| "none" \| "lttb" \| "minmax"` | `"none"` | Optional downsampling for ultra-dense clouds. |
| `maxRenderPoints` | `number` | `10000` | Maximum markers drawn per series when decimated. |
