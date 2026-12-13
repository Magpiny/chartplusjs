# Canvas Host & Interactivity in React

When building React components, **`ChartCanvasHost`** handles all browser `<canvas>` plumbing automatically:

- **Responsive HiDPI sizing:** Watches the `<canvas>` with `ResizeObserver` and scales `canvas.width` / `canvas.height` by `window.devicePixelRatio` so lines and typography stay razor-sharp on Retina/4K displays.
- **Frame coalescing:** Multiple updates in one tick coalesce into a single `requestAnimationFrame` paint via `host.requestRender()`.
- **Nearest-point hover & C++ tooltips:** Runs C++23 `hitTest` on pointer movement, renders native crosshairs/readout pills on Cartesian charts (automatically omitting Cartesian crosshairs on circular/stage charts where `chart.hasCartesianAxes()` is `false`), and fires `onHover(hit, cursor)` for React UI cards.
- **Zero-config clickable legends:** Hit-tests wrapped legend swatches via `computeLegendItems` and toggles series/slice/band/stage/branch visibility automatically via `chart.setLegendItemVisible(seriesIdx, nextVisible)` — or invokes your custom `onLegendClick(seriesIdx, nextVisible)` override when supplied.

---

## Reusable React Hook Pattern (`useChartplusCanvas`)

If your React app has many chart pages, create this small reusable hook once in `src/hooks/useChartplusCanvas.ts`:

```ts
// File: src/hooks/useChartplusCanvas.ts
// Directory: my-chartplus-app/src/hooks/
// Purpose: Reusable React hook that initializes ChartplusRuntime, mounts a chart
//          onto a <canvas> ref, and guarantees StrictMode-safe disposal on unmount.

import { useEffect, useRef } from "react";
import {
    ChartBase,
    ChartCanvasHost,
    type ChartCanvasHostOptions,
    type ChartplusRuntime,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function useChartplusCanvas<TChart extends ChartBase>(
    buildChart: (runtime: ChartplusRuntime) => {
        chart: TChart;
        hostOptions?: ChartCanvasHostOptions;
        afterMount?: (chart: TChart, host: ChartCanvasHost) => void;
    },
) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const { chart, hostOptions, afterMount } = buildChart(runtime);
            const host = new ChartCanvasHost(canvasRef.current, chart, hostOptions);
            afterMount?.(chart, host);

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

    return canvasRef;
}
```

Now any React chart component becomes concise and declarative:

```tsx
// File: src/components/QuickLineCard.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Consumes useChartplusCanvas to render an interactive LineChart in 25 lines.

import { useState } from "react";
import { LineChart } from "chartplusjs";
import { useChartplusCanvas } from "../hooks/useChartplusCanvas";

export function QuickLineCard() {
    const [readout, setReadout] = useState("Move cursor over the curve");

    const canvasRef = useChartplusCanvas((runtime) => {
        const chart = new LineChart(runtime, {
            title: "Server Response Latency",
            xAxisTitle: "Minute",
            yAxisTitle: "p99 (ms)",
        });

        chart.addSeries(
            { name: "API Gateway", color: "#38bdf8", mode: "area", showMarkers: true },
            new Float64Array([0, 18.2, 1, 21.4, 2, 19.7, 3, 24.1, 4, 17.9]),
        );

        return {
            chart,
            hostOptions: {
                hoverCrosshair: true,
                onHover: (hit) =>
                    setReadout(
                        hit
                            ? `Minute ${hit.dataPoint.x}: ${hit.dataPoint.y.toFixed(1)} ms`
                            : "Move cursor over the curve",
                    ),
                onLegendClick: (idx, vis) => chart.setSeriesVisible(idx, vis),
            },
        };
    });

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
            <p className="chart-status">{readout}</p>
        </div>
    );
}
```
