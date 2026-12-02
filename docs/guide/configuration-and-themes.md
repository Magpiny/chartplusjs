# Configuration, Themes & 3D Projection

Every chart in `chartplusjs` accepts a `ChartConfig` object both in its constructor (`new LineChart(runtime, config)`) and dynamically via `chart.setConfig(config)`.

Below is a complete **React + TypeScript** component showing how to let users switch **themes**, toggle **2D vs. 3D projection**, and switch **linear vs. logarithmic axes** live without recreating the chart!

---

## Interactive Theme & 2D/3D Switcher in React

```tsx
// File: src/components/ConfigurableChart.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Demonstrates updating ChartConfig dynamically (themes, 2D/3D projection,
//          and axis scaling) on an already-mounted chart using React state.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    ColumnChart,
    CpCategoricalStackMode,
    CpRenderDimension,
    CpScaleType,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ConfigurableChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<ColumnChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);

    const [theme, setTheme] = useState<CpThemePreset>(CpThemePreset.MIDNIGHT_PRO);
    const [is3D, setIs3D] = useState<boolean>(true);
    const [logScale, setLogScale] = useState<boolean>(false);

    // 1. Mount chart once
    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ColumnChart(
                runtime,
                { title: "Dynamic Theme & 3D Switcher" },
                { stackMode: CpCategoricalStackMode.GROUPED, showValueLabels: true },
            );

            chart.setCategories(["Tier 1", "Tier 2", "Tier 3", "Tier 4"]);
            chart.addSeries({
                name: "Requests / sec",
                color: hexToRgba("#38bdf8"),
                values: [120, 480, 1950, 8200],
            });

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

    // 2. Push updated ChartConfig into C++23 whenever React controls change
    useEffect(() => {
        if (!chartRef.current || !hostRef.current) return;

        chartRef.current.setConfig({
            title: "Dynamic Theme & 3D Switcher",
            subtitle: `${is3D ? "Isometric 3D" : "Flat 2D"} • ${logScale ? "Log10 Y-Axis" : "Linear Y-Axis"}`,
            xAxisTitle: "Service Tier",
            yAxisTitle: "Throughput (req/s)",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 22,
                angleDeg: 32,
                topLightFactor: 1.18,
                sideShadeFactor: 0.72,
            },
            yAxisConfig: {
                scaleType: logScale ? CpScaleType.LOGARITHMIC : CpScaleType.LINEAR,
                targetTickCount: 6,
                snapBoundsToTicks: true,
                anchorZero: !logScale, // Log10 requires strictly positive domain (> 0)
            },
        });

        hostRef.current.requestRender();
    }, [theme, is3D, logScale]);

    return (
        <div className="chart-card">
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
                <select
                    value={theme}
                    onChange={(e) => setTheme(Number(e.target.value) as CpThemePreset)}
                >
                    <option value={CpThemePreset.MIDNIGHT_PRO}>Midnight Pro (Dark)</option>
                    <option value={CpThemePreset.CLINICAL_LIGHT}>Clinical Light (Daylight)</option>
                    <option value={CpThemePreset.NORDIC_SLATE}>Nordic Slate</option>
                    <option value={CpThemePreset.TERMINAL_AMBER}>Terminal Amber</option>
                </select>

                <button type="button" onClick={() => setIs3D((v) => !v)}>
                    Projection: {is3D ? "3D" : "2D"}
                </button>

                <button type="button" onClick={() => setLogScale((v) => !v)}>
                    Y-Axis: {logScale ? "Logarithmic" : "Linear"}
                </button>
            </div>

            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

## Built-In Themes Reference

| Enum Value | String Literal | Best For |
| :--- | :--- | :--- |
| `CpThemePreset.MIDNIGHT_PRO` | `"midnight-pro"` | Dark navy dashboards with luminous sky-blue, emerald & amber accents (default). |
| `CpThemePreset.CLINICAL_LIGHT` | `"clinical-light"` | Smoke-white daylight apps, PDF reports, and scientific papers. |
| `CpThemePreset.NORDIC_SLATE` | `"nordic-slate"` | Muted cool slate analytics UIs. |
| `CpThemePreset.TERMINAL_AMBER` | `"terminal-amber"` | High-contrast trading terminals and industrial oscilloscopes. |

---

## Color Input Formats (`ColorInput`)

Every color property in `chartplusjs` accepts hex strings (`"#38bdf8"`, `"#38bdf8cc"`) or `{ r, g, b, a }` objects via `hexToRgba` and `rgba`:

```ts
import { hexToRgba, rgba } from "chartplusjs";

const skyHex = "#38bdf8";
const skyTranslucent = hexToRgba("#38bdf8", 180);
const navyRgba = rgba(11, 29, 58, 255);
```
