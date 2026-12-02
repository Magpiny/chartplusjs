# 8. Scientific Matrix Heatmap (`HeatmapChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_HEATMAP</span>
  <span class="cp-pill">Viridis • Plasma • Thermal • Diverging + 3D Prisms</span>
</div>

![Scientific Matrix Heatmap](/showcase/heat_map.png)

`HeatmapChart` maps dense row-major 2D scalar matrices (`rows × cols`) onto perceptual scientific color ramps (`VIRIDIS`, `PLASMA`, `THERMAL`, `DIVERGING_COOL_WARM`), complete with a continuous scale colorbar, optional cell value labels, and 2D flat tiles or 3D height-extruded prism surfaces.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest heatmap-chart-demo --template react-ts
cd heatmap-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

Create `src/lib/chartplus.ts` and `src/components/LatencyMatrixHeatmap.tsx` so your folder looks like this:

```text
heatmap-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── LatencyMatrixHeatmap.tsx
```

---

## Step 2: Add Every File (Copy & Paste Ready)

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: heatmap-chart-demo/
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
// Directory: heatmap-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: heatmap-chart-demo/src/lib/
// Purpose: Loads and caches the ChartplusJS WebAssembly runtime once for the entire app.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/LatencyMatrixHeatmap.tsx`

```tsx
// File: src/components/LatencyMatrixHeatmap.tsx
// Directory: heatmap-chart-demo/src/components/
// Purpose: Renders a 5x6 inter-region network latency heatmap in React + TypeScript
//          with interactive scientific color palette selector and 2D/3D prism toggle.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpHeatmapPalette,
    CpRenderDimension,
    CpThemePreset,
    HeatmapChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

const ROWS = ["us-east", "us-west", "eu-west", "ap-south", "sa-east"];
const COLS = ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"];

// Row-major 5 rows x 6 cols matrix (length = 30)
const LATENCY_MS = new Float64Array([
    18.2, 16.5, 24.1, 38.4, 42.0, 27.6,
    22.8, 19.4, 21.0, 34.7, 46.2, 31.5,
    14.6, 15.1, 29.8, 44.3, 39.1, 22.4,
    31.0, 28.7, 48.5, 62.1, 55.8, 37.9,
    26.4, 24.9, 33.2, 51.6, 49.0, 34.1,
]);

type PaletteChoice = "viridis" | "plasma" | "thermal" | "diverging";

const PALETTE_MAP: Record<PaletteChoice, CpHeatmapPalette> = {
    viridis: CpHeatmapPalette.VIRIDIS,
    plasma: CpHeatmapPalette.PLASMA,
    thermal: CpHeatmapPalette.THERMAL,
    diverging: CpHeatmapPalette.DIVERGING_COOL_WARM,
};

export function LatencyMatrixHeatmap() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<HeatmapChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);

    const [palette, setPalette] = useState<PaletteChoice>("viridis");
    const [is3D, setIs3D] = useState(false);

    // 1. Mount and populate the HeatmapChart once
    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new HeatmapChart(
                runtime,
                {
                    title: "Global Edge p99 Latency Matrix (ms)",
                    subtitle: "Row-Major Float64 Matrix + Continuous Scientific Colorbar",
                    xAxisTitle: "UTC Window",
                    yAxisTitle: "Cloud Region",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                {
                    palette: CpHeatmapPalette.VIRIDIS,
                    cellGapPx: 2.0,
                    showAxisLabels: true,
                    showCellValues: true,
                    valuePrecision: 1,
                },
            );

            chart.setRowLabels(ROWS);
            chart.setColumnLabels(COLS);
            chart.setMatrix(ROWS.length, COLS.length, LATENCY_MS);

            const host = new ChartCanvasHost(canvasRef.current, chart);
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

    // 2. Update scientific color palette and 2D/3D prism surface when controls change
    useEffect(() => {
        const chart = chartRef.current;
        const host = hostRef.current;
        if (!chart || !host) return;

        chart.setOptions({
            palette: PALETTE_MAP[palette],
            cellGapPx: 2.0,
            showAxisLabels: true,
            showCellValues: !is3D,
            valuePrecision: 1,
        });

        chart.setConfig({
            title: "Global Edge p99 Latency Matrix (ms)",
            subtitle: "Row-Major Float64 Matrix + Continuous Scientific Colorbar",
            xAxisTitle: "UTC Window",
            yAxisTitle: "Cloud Region",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 28,
                angleDeg: 35,
            },
        });

        host.requestRender();
    }, [palette, is3D]);

    return (
        <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>Palette:</span>
                    <select
                        value={palette}
                        onChange={(e) => setPalette(e.target.value as PaletteChoice)}
                        style={{ padding: "8px 12px", borderRadius: 8 }}
                    >
                        <option value="viridis">Viridis</option>
                        <option value="plasma">Plasma</option>
                        <option value="thermal">Thermal</option>
                        <option value="diverging">Diverging Cool-Warm</option>
                    </select>
                </label>

                <button
                    type="button"
                    onClick={() => setIs3D((prev) => !prev)}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Surface: {is3D ? "3D Extruded Prisms" : "2D Flat Matrix"}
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
// Directory: heatmap-chart-demo/src/
// Purpose: Root React component mounting the LatencyMatrixHeatmap demo.

import { LatencyMatrixHeatmap } from "./components/LatencyMatrixHeatmap";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>8. Scientific Matrix Heatmap</h1>
            <LatencyMatrixHeatmap />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```

Use the **Palette** dropdown to switch live between Viridis, Plasma, Thermal, and Diverging Cool-Warm color scales, or click **Surface** to extrude each matrix cell into a 3D prism proportional to its value.

---

## `HeatmapOptions` Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `palette` | `CpHeatmapPalette \| "viridis" \| "plasma" \| "thermal" \| "diverging"` | `"viridis"` | Perceptual scientific color ramp applied to `[minValue, maxValue]`. |
| `minValue` | `number` | `NaN` (auto) | Explicit lower clamp; leave omitted or `NaN` to auto-scale to matrix minimum. |
| `maxValue` | `number` | `NaN` (auto) | Explicit upper clamp; leave omitted or `NaN` to auto-scale to matrix maximum. |
| `cellGapPx` | `number` | `1.5` | Spacing between adjacent matrix cells in CSS pixels. |
| `showAxisLabels` | `boolean` | `true` | Draws row and column labels set via `setRowLabels()` / `setColumnLabels()`. |
| `showCellValues` | `boolean` | `false` | Prints numeric cell values directly inside each 2D tile. |
| `valuePrecision` | `number` | `1` | Decimal precision used when `showCellValues: true`. |
