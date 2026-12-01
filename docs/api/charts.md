# Chart Families & Options

All chart classes extend `ChartBase`, inheriting:

- `chartType` / `getType()`
- `setConfig(config)`
- `setHoverOverlay(overlay)` / `clearHoverOverlay()`
- `computeLegendItems(viewport)`
- `buildFrame(viewport, frameList?)` / `renderFrame(frameList, viewport)`
- `attachInteractiveCanvas(canvas, options?)`
- `clearData()`
- `destroy()` / `dispose()` / `[Symbol.dispose]()`

## Available Chart Classes

| Class | C++ Kernel | Primary Methods |
| :--- | :--- | :--- |
| `LineChart` | `CP_CHART_LINE` | `addSeries`, `updateSeriesData`, `pushLiveSample`, `pushLiveSamples`, `drainTelemetryQueue`, `resetLiveSessionYBounds`, `setSeriesVisible`, `clearSeries`, `hitTest` / `findNearestPoint` |
| `LiveTelemetryChart` | `CP_CHART_LINE` + `SpscTelemetryQueue` | `pushSample`, `pushBatch`, `flushQueue`, `telemetryQueue`, `streamSeriesIndex` |
| `ScatterChart` | `CP_CHART_SCATTER` | `addSeries`, `updateSeriesData`, `setSeriesVisible`, `clearSeries` |
| `ColumnChart` | `CP_CHART_COLUMN` | `setCategories`, `setOptions`, `addSeries`, `updateSeriesValues`, `setSeriesVisible` |
| `BarChart` | `CP_CHART_BAR` | `setCategories`, `setOptions`, `addSeries`, `updateSeriesValues`, `setSeriesVisible` |
| `ComboChart` | `CP_CHART_COMBO` | `setCategories`, `addColumnSeries`, `addLineSeries` (supports `useSecondaryYAxis: true`) |
| `CandlestickChart` | `CP_CHART_CANDLESTICK` | `setOptions`, `setSamples`, `appendSample`, `updateLastSample` |
| `PieChart` | `CP_CHART_PIE` | `setOptions` (`innerRadiusRatio > 0` for Doughnut), `addSlice`, `setSlices`, `setSliceVisible` |
| `HeatmapChart` | `CP_CHART_HEATMAP` | `setOptions`, `setMatrix`, `setCellValue`, `setColumnLabels`, `setRowLabels`, `HeatmapChart.samplePalette` |
| `HistogramChart` | `CP_CHART_HISTOGRAM` | `setOptions`, `setSamples`, `appendSample`, `appendSamples`, `getBins` |

## Telemetry & Analytics Utilities

- `SpscTelemetryQueue`: wait-free single-producer single-consumer queue (`tryPush`, `pushBatch`, `tryPop`, `drainInto`, `readAvailable`, `writeAvailable`, `reset`).
- `RingBuffer` (`TelemetryRingBuffer`): fixed-capacity circular buffer (`tryPush`, `copySnapshot`, `size`, `capacity`, `clear`).
- `decimateLttb(runtime, points, targetCount)`: perceptual downsampling in C++23.
- `decimateMinMax(runtime, points, bucketCount)`: vertical extrema-preserving downsampling in C++23.
- `computeSeriesStats(runtime, points)`: single-pass count, min, max, mean, variance, and stdDev.
