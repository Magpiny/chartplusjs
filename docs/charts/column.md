# 3. Vertical Column Chart (`ColumnChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_COLUMN</span>
  <span class="cp-pill">Grouped & Stacked</span>
</div>

![Vertical Column Chart](/showcase/column.png)

`ColumnChart` compares categorical values across multiple series in **side-by-side grouped** (`GROUPED`) or **cumulative stacked** (`STACKED`) vertical columns, supporting formatted numeric callouts above columns and shaded isometric 3D prisms.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest column-chart-demo --template react-ts
cd column-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

```text
column-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── RegionalColumnChart.tsx
```

---

## Step 2: Add the Project Files

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: column-chart-demo/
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
// Directory: column-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: column-chart-demo/src/lib/
// Purpose: Singleton WebAssembly loader shared across React components.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/RegionalColumnChart.tsx`

```tsx
// File: src/components/RegionalColumnChart.tsx
// Directory: column-chart-demo/src/components/
// Purpose: React + TypeScript component rendering quarterly regional revenue as
//          grouped or stacked vertical columns with a live layout toggle.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    ColumnChart,
    CpCategoricalStackMode,
    CpRenderDimension,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function RegionalColumnChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<ColumnChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);

    const [stacked, setStacked] = useState(false);
    const [is3D, setIs3D] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ColumnChart(
                runtime,
                {
                    title: "Quarterly Regional Revenue",
                    subtitle: "Grouped & Stacked 2D / 3D Vertical Columns",
                    xAxisTitle: "Quarter",
                    yAxisTitle: "USD (Millions)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                {
                    stackMode: CpCategoricalStackMode.GROUPED,
                    categoryFillRatio: 0.74,
                    groupGapRatio: 0.14,
                    showCategoryLabels: true,
                    showValueLabels: true,
                },
            );

            chart.setCategories(["Q1", "Q2", "Q3", "Q4"]);
            chart.addSeries({
                name: "East Africa",
                color: hexToRgba("#38bdf8"),
                values: [14.2, 18.6, 22.1, 27.4],
            });
            chart.addSeries({
                name: "EMEA",
                color: hexToRgba("#34d399"),
                values: [19.5, 21.0, 20.4, 25.8],
            });
            chart.addSeries({
                name: "North America",
                color: hexToRgba("#fbbf24"),
                values: [24.0, 26.2, 29.5, 33.1],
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
        chartRef.current.setOptions({
            stackMode: stacked ? CpCategoricalStackMode.STACKED : CpCategoricalStackMode.GROUPED,
            categoryFillRatio: 0.74,
            groupGapRatio: 0.14,
            showCategoryLabels: true,
            showValueLabels: true,
        });
        chartRef.current.setConfig({
            title: "Quarterly Regional Revenue",
            subtitle: `${stacked ? "Stacked" : "Grouped"} • ${is3D ? "3D Prisms" : "2D Flat"}`,
            xAxisTitle: "Quarter",
            yAxisTitle: "USD (Millions)",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 20,
                angleDeg: 32,
            },
        });
        hostRef.current.requestRender();
    }, [stacked, is3D]);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setStacked((v) => !v)}>
                    Mode: {stacked ? "Stacked" : "Grouped"}
                </button>
                <button type="button" onClick={() => setIs3D((v) => !v)}>
                    Projection: {is3D ? "3D" : "2D"}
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
// Directory: column-chart-demo/src/
// Purpose: Root application shell mounting the RegionalColumnChart component.

import { RegionalColumnChart } from "./components/RegionalColumnChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>3. Vertical Column Chart</h1>
            <RegionalColumnChart />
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

## `BarColumnOptions` Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `stackMode` | `CpCategoricalStackMode \| "grouped" \| "stacked"` | `"grouped"` | Clustered side-by-side vs. cumulative stacked bars. |
| `categoryFillRatio` | `number` | `0.72` | Fraction of category slot width occupied `[0.1, 0.95]`. |
| `groupGapRatio` | `number` | `0.14` | Gap fraction between grouped bars `[0.0, 0.5]`. |
| `showCategoryLabels` | `boolean` | `true` | Draws category names along the category axis. |
| `showValueLabels` | `boolean` | `false` | Draws formatted numeric values above columns. |
