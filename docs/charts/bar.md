# 4. Horizontal Bar Chart (`BarChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_BAR</span>
  <span class="cp-pill">Auto Left-Margin Sizing</span>
</div>

![Horizontal Bar Chart](/showcase/bar.png)

`BarChart` renders grouped or cumulative stacked horizontal bars along the vertical category axis, automatically widening the left plot margin so long category labels remain completely legible.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest bar-chart-demo --template react-ts
cd bar-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

```text
bar-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── ThroughputBarChart.tsx
```

---

## Step 2: Add the Project Files

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: bar-chart-demo/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling.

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
// Directory: bar-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: bar-chart-demo/src/lib/
// Purpose: Singleton WebAssembly loader shared across React components.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/ThroughputBarChart.tsx`

```tsx
// File: src/components/ThroughputBarChart.tsx
// Directory: bar-chart-demo/src/components/
// Purpose: React + TypeScript component rendering stacked horizontal benchmark bars
//          with clickable legend series toggles and 2D/3D switching.

import { useEffect, useRef, useState } from "react";
import {
    BarChart,
    ChartCanvasHost,
    CpCategoricalStackMode,
    CpRenderDimension,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ThroughputBarChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<BarChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);
    const [is3D, setIs3D] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new BarChart(
                runtime,
                {
                    title: "Engine Throughput Benchmarks",
                    subtitle: "Stacked Horizontal Bars (Core Compute + Arena Emit)",
                    xAxisTitle: "Operations / sec (Millions)",
                    yAxisTitle: "Kernel Stage",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                {
                    stackMode: CpCategoricalStackMode.STACKED,
                    categoryFillRatio: 0.72,
                    showCategoryLabels: true,
                    showValueLabels: true,
                },
            );

            chart.setCategories(["LTTB", "SPSC Queue", "2D Render", "3D Extrude"]);
            chart.addSeries({
                name: "Core Compute",
                color: hexToRgba("#818cf8"),
                values: [42, 68, 54, 39],
            });
            chart.addSeries({
                name: "Arena Emit",
                color: hexToRgba("#2dd4bf"),
                values: [18, 24, 21, 19],
            });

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
            title: "Engine Throughput Benchmarks",
            subtitle: "Stacked Horizontal Bars (Core Compute + Arena Emit)",
            xAxisTitle: "Operations / sec (Millions)",
            yAxisTitle: "Kernel Stage",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 18,
                angleDeg: 32,
            },
        });
        hostRef.current.requestRender();
    }, [is3D]);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
                <button type="button" onClick={() => setIs3D((v) => !v)}>
                    Projection: {is3D ? "3D Bars" : "2D Flat"}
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
// Directory: bar-chart-demo/src/
// Purpose: Root application shell mounting the ThroughputBarChart component.

import { ThroughputBarChart } from "./components/ThroughputBarChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>4. Horizontal Bar Chart</h1>
            <ThroughputBarChart />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```
