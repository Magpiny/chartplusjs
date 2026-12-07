# 27–28. Multi-Layer Composite Overlays (`CompositeChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_COMPOSITE</span>
  <span class="cp-pill">Primary + Secondary Y-Axis Layers</span>
</div>

![Composite Multi-Layer Chart](/showcase/composite.png)

`CompositeChart` lets you combine multiple independent chart instances onto a single synchronized coordinate system — mapping each layer to either the **Primary Left Y-Axis** (`CpCompositeYAxis.PRIMARY`) or **Secondary Right Y-Axis** (`CpCompositeYAxis.SECONDARY`), with live per-layer visibility toggling (`setLayerVisible`).

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest composite-chart-demo --template react-ts
cd composite-chart-demo
pnpm install
pnpm add chartplusjs
```

## Step 2: Build a Dual-Axis Composite Component

```tsx
// File: src/components/CompositeOverlayDemo.tsx
// Directory: composite-chart-demo/src/components/
// Purpose: Overlays a primary area LineChart with a secondary-axis signal LineChart
//          inside a single CompositeChart with an interactive layer toggle button.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CompositeChart,
    CpCompositeYAxis,
    CpLineSeriesMode,
    CpThemePreset,
    LineChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function CompositeOverlayDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const compositeRef = useRef<CompositeChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);
    const [showSecondary, setShowSecondary] = useState(true);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const primaryLayer = new LineChart(runtime);
            primaryLayer.addSeries(
                { name: "Temperature (°C)", color: "#38bdf8", mode: CpLineSeriesMode.AREA_FILLED },
                [
                    { x: 0, y: 21.4 },
                    { x: 1, y: 22.8 },
                    { x: 2, y: 24.1 },
                    { x: 3, y: 23.5 },
                    { x: 4, y: 25.0 },
                ],
            );

            const secondaryLayer = new LineChart(runtime);
            secondaryLayer.addSeries(
                { name: "Humidity (%)", color: "#fbbf24", mode: CpLineSeriesMode.LINE_ONLY, lineWidth: 2.5 },
                [
                    { x: 0, y: 62 },
                    { x: 1, y: 58 },
                    { x: 2, y: 54 },
                    { x: 3, y: 60 },
                    { x: 4, y: 51 },
                ],
            );

            const composite = new CompositeChart(runtime, {
                title: "Chamber Temperature & Relative Humidity",
                xAxisTitle: "Hour",
                yAxisTitle: "Temperature (°C)",
                hasSecondaryYAxis: true,
                secondaryYAxisTitle: "Humidity (%)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                showGrid: true,
                showLegend: true,
            });

            composite.addLayer(primaryLayer, CpCompositeYAxis.PRIMARY);
            composite.addLayer(secondaryLayer, CpCompositeYAxis.SECONDARY);

            const host = new ChartCanvasHost(canvasRef.current, composite);
            compositeRef.current = composite;
            hostRef.current = host;

            cleanup = () => {
                compositeRef.current = null;
                hostRef.current = null;
                host.dispose();
                composite.dispose();
                secondaryLayer.dispose();
                primaryLayer.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    const toggleSecondary = () => {
        const next = !showSecondary;
        setShowSecondary(next);
        compositeRef.current?.setLayerVisible(1, next);
        hostRef.current?.requestRender();
    };

    return (
        <div>
            <button
                type="button"
                onClick={toggleSecondary}
                style={{ marginBottom: 14, padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
            >
                Secondary Humidity Layer: {showSecondary ? "Visible" : "Hidden"}
            </button>
            <canvas
                ref={canvasRef}
                style={{ width: "100%", height: 480, display: "block", borderRadius: 12 }}
            />
        </div>
    );
}
```
