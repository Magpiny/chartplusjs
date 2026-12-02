# 5. Dual-Axis Combo Chart (`ComboChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_COMBO</span>
  <span class="cp-pill">Left Y-Axis Columns + Right Y-Axis Curve</span>
</div>

![Dual-Axis Combo Chart](/showcase/combo.png)

`ComboChart` plots vertical categorical columns on the primary left Y-axis alongside continuous line or filled-area series mapped to either the primary left Y-axis or an independent secondary right Y-axis (`hasSecondaryYAxis: true` + `useSecondaryYAxis: true`).

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest combo-chart-demo --template react-ts
cd combo-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

```text
combo-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── RevenueYieldComboChart.tsx
```

---

## Step 2: Add the Project Files

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: combo-chart-demo/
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
// Directory: combo-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: combo-chart-demo/src/lib/
// Purpose: Singleton WebAssembly loader shared across React components.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/RevenueYieldComboChart.tsx`

```tsx
// File: src/components/RevenueYieldComboChart.tsx
// Directory: combo-chart-demo/src/components/
// Purpose: React + TypeScript component rendering monthly session volume columns on the
//          left Y-axis and percentage conversion yield on the right secondary Y-axis.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    ComboChart,
    CpCategoricalStackMode,
    CpLineDashStyle,
    CpLineSeriesMode,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function RevenueYieldComboChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ComboChart(
                runtime,
                {
                    title: "Monthly Volume vs. Conversion Yield",
                    subtitle: "Primary Vertical Columns + Secondary Right Y-Axis Curve",
                    xAxisTitle: "Month",
                    yAxisTitle: "Active Sessions (k)",
                    hasSecondaryYAxis: true,
                    secondaryYAxisTitle: "Conversion Yield (%)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showGrid: true,
                    showLegend: true,
                },
                CpCategoricalStackMode.GROUPED,
            );

            chart.setCategories(["Jan", "Feb", "Mar", "Apr", "May", "Jun"]);

            // Primary left Y-axis columns
            chart.addColumnSeries({
                name: "Sessions (k)",
                color: hexToRgba("#38bdf8"),
                values: [120, 145, 162, 190, 215, 248],
            });

            // Secondary right Y-axis line overlay
            chart.addLineSeries({
                name: "Conversion (%)",
                color: hexToRgba("#fbbf24"),
                mode: CpLineSeriesMode.LINE_ONLY,
                dashStyle: CpLineDashStyle.SOLID,
                useSecondaryYAxis: true,
                showMarkers: true,
                lineWidth: 2.6,
                values: [3.2, 3.8, 4.1, 4.6, 4.9, 5.4],
            });

            const host = new ChartCanvasHost(canvasRef.current, chart);

            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{ width: "100%", height: 500, display: "block", borderRadius: 12 }}
        />
    );
}
```

### 5. `src/App.tsx`

```tsx
// File: src/App.tsx
// Directory: combo-chart-demo/src/
// Purpose: Root application shell mounting the RevenueYieldComboChart component.

import { RevenueYieldComboChart } from "./components/RevenueYieldComboChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>5. Dual-Axis Combo Chart</h1>
            <RevenueYieldComboChart />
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

## `ComboLineSeriesSpec` Options Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | `""` | Legend label for the overlaid curve. |
| `color` | `ColorInput` | Theme cyclic | Custom `#hex` or RGBA color. |
| `mode` | `CpLineSeriesMode \| "line" \| "area"` | `"line"` | Stroke-only curve or baseline area fill. |
| `dashStyle` | `CpLineDashStyle \| "solid" \| "dashed" \| "dotted"` | `"solid"` | Stroke dash style. |
| `lineWidth` | `number` | `0.0` (theme) | Stroke width in CSS pixels. |
| `showMarkers` | `boolean` | `false` | Draws circular markers at category centers. |
| `useSecondaryYAxis` | `boolean` | `false` | Maps values onto the right secondary Y-axis when `true`. |
| `values` | `readonly number[] \| Float64Array` | *(required)* | Category-aligned Y magnitudes. |
