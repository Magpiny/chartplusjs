# 7. Pie & Annular Doughnut Chart (`PieChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_PIE</span>
  <span class="cp-pill">Solid Pie • Annular Doughnut • 3D Cylinder</span>
</div>

![Pie & Annular Doughnut Chart](/showcase/pie_chart.png)

`PieChart` renders proportional radial wedges as either a solid pie (`innerRadiusRatio: 0`) or an annular doughnut (`innerRadiusRatio: 0.55`), with support for exploded highlight slices (`exploded: true`), 3D cylinder extrusion (`CpRenderDimension.DIM_3D` + `extrudeDepthPx`), and interactive legend toggling that automatically recalculates visible percentage shares.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest pie-doughnut-demo --template react-ts
cd pie-doughnut-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

Create `src/lib/chartplus.ts` and `src/components/ComputeAllocationPieChart.tsx` so your folder looks like this:

```text
pie-doughnut-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── ComputeAllocationPieChart.tsx
```

---

## Step 2: Add Every File (Copy & Paste Ready)

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: pie-doughnut-demo/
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
// Directory: pie-doughnut-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: pie-doughnut-demo/src/lib/
// Purpose: Loads and caches the ChartplusJS WebAssembly runtime once for the entire app.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/ComputeAllocationPieChart.tsx`

```tsx
// File: src/components/ComputeAllocationPieChart.tsx
// Directory: pie-doughnut-demo/src/components/
// Purpose: Renders an interactive Pie / Annular Doughnut chart in React + TypeScript
//          with Doughnut vs Solid Pie toggle, 2D vs 3D cylinder extrusion toggle,
//          and click-on-legend slice filtering.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpRenderDimension,
    CpThemePreset,
    hexToRgba,
    PieChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ComputeAllocationPieChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<PieChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);

    const [isDoughnut, setIsDoughnut] = useState(true);
    const [is3D, setIs3D] = useState(true);

    // 1. Mount and initialize the PieChart once
    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new PieChart(
                runtime,
                {
                    title: "GPU Cluster Compute Allocation",
                    subtitle: "Click any legend item to toggle a slice and recompute % shares",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showLegend: true,
                    projection3d: {
                        dimension: CpRenderDimension.DIM_3D,
                        depthPixels: 22,
                        angleDeg: 35,
                    },
                },
                {
                    innerRadiusRatio: 0.52,
                    startAngleDeg: -90,
                    explodeOffsetPx: 14,
                    extrudeDepthPx: 22,
                    showSliceLabels: true,
                    showPercentages: true,
                },
            );

            chart.setSlices([
                {
                    label: "LLM Training",
                    value: 44,
                    color: hexToRgba("#38bdf8"),
                    exploded: true,
                },
                {
                    label: "Real-Time Inference",
                    value: 28,
                    color: hexToRgba("#0284c7"),
                },
                {
                    label: "Feature Pipelines",
                    value: 16,
                    color: hexToRgba("#818cf8"),
                },
                {
                    label: "Eval & Benchmarks",
                    value: 12,
                    color: hexToRgba("#2dd4bf"),
                },
            ]);

            // Clicking a legend item toggles that slice's visibility and redraws
            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onLegendClick: (sliceIndex, nextVisible) => {
                    chart.setSliceVisible(sliceIndex, nextVisible);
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

    // 2. Update Doughnut/Pie inner radius and 2D/3D cylinder extrusion when controls change
    useEffect(() => {
        const chart = chartRef.current;
        const host = hostRef.current;
        if (!chart || !host) return;

        chart.setOptions({
            innerRadiusRatio: isDoughnut ? 0.52 : 0.0,
            startAngleDeg: -90,
            explodeOffsetPx: 14,
            extrudeDepthPx: is3D ? 22 : 0,
            showSliceLabels: true,
            showPercentages: true,
        });

        chart.setConfig({
            title: "GPU Cluster Compute Allocation",
            subtitle: "Click any legend item to toggle a slice and recompute % shares",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            showLegend: true,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 22,
                angleDeg: 35,
            },
        });

        host.requestRender();
    }, [isDoughnut, is3D]);

    return (
        <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                <button
                    type="button"
                    onClick={() => setIsDoughnut((prev) => !prev)}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Shape: {isDoughnut ? "Annular Doughnut (52% Hole)" : "Solid Radial Pie"}
                </button>
                <button
                    type="button"
                    onClick={() => setIs3D((prev) => !prev)}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Depth: {is3D ? "3D Extruded Cylinder" : "2D Flat"}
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
// Directory: pie-doughnut-demo/src/
// Purpose: Root React component mounting the ComputeAllocationPieChart demo.

import { ComputeAllocationPieChart } from "./components/ComputeAllocationPieChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>7. Pie & Annular Doughnut Chart</h1>
            <ComputeAllocationPieChart />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```

Click **Shape** to switch between an annular doughnut and a solid pie, **Depth** to toggle 3D cylinder extrusion, or click any **legend item** inside the canvas to hide/show slices while watching percentage labels automatically re-normalize.

---

## `PieChartOptions` & `PieSliceSpec` Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `innerRadiusRatio` | `number` | `0.0` | `0.0` renders a solid pie; `(0.0, 0.9)` carves an annular doughnut cutout. |
| `startAngleDeg` | `number` | `-90.0` | Starting angle in degrees (`-90` starts at 12 o'clock). |
| `explodeOffsetPx` | `number` | `12.0` | Outward radial offset in CSS pixels for slices with `exploded: true`. |
| `extrudeDepthPx` | `number` | `20.0` | Vertical 3D cylinder wall height when `DIM_3D` is active. |
| `showSliceLabels` | `boolean` | `true` | Renders external radial leader lines and slice text callouts. |
| `showPercentages` | `boolean` | `true` | Appends normalized percentage share (e.g. `44.0%`) to each visible slice label. |
