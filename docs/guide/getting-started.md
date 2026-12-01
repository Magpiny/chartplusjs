# Getting Started

`chartplusjs` wraps the C++23 `chartplus` kernel compiled to WebAssembly (`chartplus_wasm.wasm`) with idiomatic TypeScript classes, deterministic resource disposal (`Symbol.dispose`), and a HiDPI HTML5 `<canvas>` host.

## Installation

```bash
npm install chartplusjs
```

## Quick Start

```typescript
import {
    ChartCanvasHost,
    CpLineSeriesMode,
    CpRenderDimension,
    CpThemePreset,
    LineChart,
    loadChartplus,
} from "chartplusjs";

const runtime = await loadChartplus();

const chart = new LineChart(runtime, {
    title: "Reactor Coolant Pressure",
    xAxisTitle: "Time (s)",
    yAxisTitle: "Pressure (bar)",
    themePreset: CpThemePreset.MIDNIGHT_PRO,
    projection3d: { dimension: CpRenderDimension.DIM_2D },
});

chart.addSeries(
    {
        name: "Primary Loop",
        mode: CpLineSeriesMode.AREA_FILLED,
        showMarkers: false,
    },
    new Float64Array([0, 142.1, 1, 143.4, 2, 142.9, 3, 144.2]),
);

const canvas = document.querySelector<HTMLCanvasElement>("#chart")!;
const host = new ChartCanvasHost(canvas, chart, {
    hoverCrosshair: true,
    onHover: (hit) => {
        if (hit) {
            console.log(`Series ${hit.seriesIdx}: (${hit.dataPoint.x}, ${hit.dataPoint.y})`);
        }
    },
});
```

## Deterministic Memory Disposal

WebAssembly heap objects are not managed by the JavaScript garbage collector. Always call `.dispose()` (or `.destroy()`) when unmounting a chart or host, or use TypeScript 5.2+ `using` declarations:

```typescript
{
    using chart = new LineChart(runtime);
    // Automatically calls chart.dispose() at block exit
}
```
