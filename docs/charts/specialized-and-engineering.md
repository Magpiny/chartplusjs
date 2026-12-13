# 21–28. Specialized & Engineering Charts

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Radar • Gantt • Waterfall • Polar • Smith • Funnel</span>
</div>

All six specialized charts use the standard Vite + React + TypeScript + `pnpm` setup (`pnpm add chartplusjs`, `optimizeDeps: { exclude: ["chartplusjs"] }` in `vite.config.ts`, and `src/lib/chartplus.ts` exporting `getChartplusRuntime()`).

---

## 21. Radar / Spider Chart

![Radar Chart](/showcase/radar.png)

```tsx
// File: src/components/RadarDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Compares two engine profiles across 5 normalized radar axes.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, RadarChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function RadarDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new RadarChart(
                runtime,
                { title: "Engine Benchmark Profile", themePreset: CpThemePreset.MIDNIGHT_PRO, showLegend: true },
                false, // polygonal spider web (true = concentric circles)
                5,
            );

            chart.setAxes([
                { label: "Frame Rate", minValue: 0, maxValue: 100 },
                { label: "Memory", minValue: 0, maxValue: 100 },
                { label: "Export Quality", minValue: 0, maxValue: 100 },
                { label: "Streaming", minValue: 0, maxValue: 100 },
                { label: "Type Safety", minValue: 0, maxValue: 100 },
            ]);

            chart.addSeries("ChartplusJS v1.9.2", [98, 95, 97, 99, 96], {
                fillArea: true,
                color: "#38bdf8",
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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 22. Gantt Timeline Chart

![Gantt Timeline Chart](/showcase/gantt.png)

```tsx
// File: src/components/GanttDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Renders a grouped release roadmap with progress fills and a launch milestone.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, GanttChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function GanttDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new GanttChart(
                runtime,
                { title: "v1.9.2 Release Schedule", xAxisTitle: "Week", themePreset: CpThemePreset.MIDNIGHT_PRO },
                true, // showProgressFill
            );

            chart.addTask({ label: "WASM ABI Sync", group: "Core", start: 0, end: 2, progress: 1.0, color: "#38bdf8" });
            chart.addTask({ label: "30 Chart Kernels", group: "Core", start: 1.5, end: 4, progress: 1.0, color: "#0ea5e9" });
            chart.addTask({ label: "Docs & TypeDoc", group: "DX", start: 3.5, end: 5.5, progress: 0.85, color: "#22c55e" });
            chart.addTask({ label: "npm Publish", group: "Release", start: 6, end: 6, isMilestone: true, color: "#fbbf24" });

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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 23. Waterfall Bridge Chart

![Waterfall Bridge Chart](/showcase/waterfall.png)

```tsx
// File: src/components/WaterfallDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Renders a quarterly profit-and-loss waterfall bridge with connector lines.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    CpThemePreset,
    CpWaterfallStepKind,
    WaterfallChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function WaterfallDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new WaterfallChart(
                runtime,
                { title: "Quarterly Operating Income Bridge ($k)", yAxisTitle: "USD ($k)", themePreset: CpThemePreset.MIDNIGHT_PRO },
                true, // showConnectors
            );

            chart
                .addStep({ label: "Gross Rev", value: 420, kind: CpWaterfallStepKind.TOTAL })
                .addStep({ label: "Upsells", value: 95, kind: CpWaterfallStepKind.DELTA })
                .addStep({ label: "Infra", value: -110, kind: CpWaterfallStepKind.DELTA })
                .addStep({ label: "R&D", value: -145, kind: CpWaterfallStepKind.DELTA })
                .addStep({ label: "Net Income", value: 260, kind: CpWaterfallStepKind.TOTAL });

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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 24. Polar Coordinate Chart

![Polar Coordinate Chart](/showcase/polar.png)

```tsx
// File: src/components/PolarDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Plots a directional cardioid antenna radiation pattern in degrees.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, PolarChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function PolarDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new PolarChart(
                runtime,
                { title: "Directional Antenna Gain Pattern", themePreset: CpThemePreset.MIDNIGHT_PRO, showLegend: true },
                false, // degrees
                false, // counter-clockwise
            );

            const pattern = Array.from({ length: 73 }, (_, i) => {
                const deg = i * 5;
                const rad = (deg * Math.PI) / 180;
                return { angle: deg, radius: 5 + 4.5 * Math.cos(rad) };
            });

            chart.addSeries("2.4 GHz Beam", pattern, {
                closeLoop: true,
                fillArea: true,
                color: "#38bdf8",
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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 25. RF Smith Chart

![RF Smith Chart](/showcase/smith.png)

```tsx
// File: src/components/SmithDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Plots a normalized complex impedance sweep (S11) on an RF Smith Chart.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpSmithInputMode, CpThemePreset, SmithChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function SmithDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new SmithChart(runtime, {
                title: "50 Ω RF Matching Network Sweep (S11)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                showLegend: true,
            });

            chart.addTrace(
                "1–6 GHz Sweep",
                [
                    { realPart: 0.4, imagPart: 0.9 },
                    { realPart: 0.7, imagPart: 0.4 },
                    { realPart: 1.0, imagPart: 0.05 },
                    { realPart: 1.4, imagPart: -0.35 },
                    { realPart: 2.1, imagPart: -0.8 },
                ],
                {
                    inputMode: CpSmithInputMode.NORMALIZED_IMPEDANCE,
                    showMarkers: true,
                    color: "#38bdf8",
                },
            );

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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 26. Funnel Conversion Chart

![Funnel Conversion Chart](/showcase/funnel.png)

```tsx
// File: src/components/FunnelDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Visualizes a 4-stage product signup and conversion funnel.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, FunnelChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function FunnelDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new FunnelChart(
                runtime,
                { title: "Product Onboarding Funnel", themePreset: CpThemePreset.MIDNIGHT_PRO },
                false, // smooth trapezoids (true = stepped bars)
            );

            chart
                .addStage({ label: "Docs Visitors", value: 24000, color: "#38bdf8" })
                .addStage({ label: "npm Installs", value: 9600, color: "#0ea5e9" })
                .addStage({ label: "First Chart Built", value: 5200, color: "#0284c7" })
                .addStage({ label: "Production Deploy", value: 2450, color: "#22c55e" });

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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 27. Wind Rose Chart

![Wind Rose Chart](/showcase/wind_rose.png)

`WindRoseChart` renders directional stacked-petal distributions across configurable compass sectors (e.g., 8 or 16 sectors) with an optional calm-center cutout, `RadialChartConfig`, and built-in clickable legend toggling (`setBandVisible`).

```tsx
// File: src/components/WindRoseDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Plots a 16-sector coastal meteorological wind rose with 3 speed bands.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, WindRoseChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function WindRoseDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new WindRoseChart(
                runtime,
                {
                    title: "Coastal Station Wind Rose",
                    subtitle: "Directional frequency (%) across 16 compass sectors",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showLegend: true,
                },
                16,   // compass sectors (N, NNE, NE, ...)
                0.08, // calm center radius ratio
            );

            chart.addBand(
                "0–10 kt",
                [4.2, 3.1, 2.5, 1.8, 2.0, 2.4, 3.6, 5.1, 6.2, 5.4, 4.0, 3.2, 3.8, 4.5, 5.0, 4.6],
                "#38bdf8",
            );
            chart.addBand(
                "10–20 kt",
                [2.8, 1.9, 1.2, 0.9, 1.1, 1.5, 2.2, 3.8, 4.9, 4.1, 2.6, 1.8, 2.1, 2.9, 3.4, 3.1],
                "#22c55e",
            );
            chart.addBand(
                "20+ kt",
                [1.1, 0.6, 0.3, 0.2, 0.3, 0.4, 0.8, 1.7, 2.4, 1.9, 1.0, 0.5, 0.7, 1.2, 1.5, 1.3],
                "#f59e0b",
            );

            // Built-in legend clicking toggles speed bands automatically via setBandVisible()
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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 480, display: "block" }} />;
}
```

---

## 28. Sunburst Hierarchical Chart

![Sunburst Hierarchical Chart](/showcase/sunburst.png)

`SunburstChart` visualizes nested part-to-whole hierarchies across concentric rings. Omit `parentId` for top-level root branches, set `parentId` to nest children, and toggle individual nodes (`setNodeVisible`) or root branches (`setBranchVisible`) interactively.

```tsx
// File: src/components/SunburstDemo.tsx
// Directory: engineering-charts/src/components/
// Purpose: Visualizes hierarchical cloud infrastructure spend across 3 levels.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, SunburstChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function SunburstDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new SunburstChart(
                runtime,
                {
                    title: "Cloud Infrastructure Spend",
                    subtitle: "Hierarchical breakdown by platform, service & workload",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showLegend: true,
                },
                0.22, // inner cutout radius ratio
                true, // showLabels
            );

            // Top-level root branches (no parentId)
            chart.addNode({ id: "compute", label: "Compute", color: "#38bdf8" });
            chart.addNode({ id: "storage", label: "Storage", color: "#22c55e" });
            chart.addNode({ id: "network", label: "Network", color: "#f59e0b" });

            // Level 2 & 3 children
            chart.addNode({ id: "k8s", parentId: "compute", label: "Kubernetes", value: 46 });
            chart.addNode({ id: "gpu", parentId: "compute", label: "GPU ML", value: 34 });
            chart.addNode({ id: "serverless", parentId: "compute", label: "Functions", value: 18 });

            chart.addNode({ id: "object", parentId: "storage", label: "Object Store", value: 32 });
            chart.addNode({ id: "block", parentId: "storage", label: "Block NVMe", value: 24 });
            chart.addNode({ id: "archive", parentId: "storage", label: "Cold Archive", value: 12 });

            chart.addNode({ id: "cdn", parentId: "network", label: "Edge CDN", value: 22 });
            chart.addNode({ id: "egress", parentId: "network", label: "Cross-Region", value: 16 });

            // Built-in legend clicking toggles top-level branches via setBranchVisible()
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

    return <canvas ref={canvasRef} style={{ width: "100%", height: 480, display: "block" }} />;
}
```
