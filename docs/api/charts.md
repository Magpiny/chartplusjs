# Chart Classes & Series Specs

All 33 chart classes extend [`ChartBase`](./runtime-and-core#chartbase) (which provides `hasCartesianAxes()`, `setLegendItemVisible()`, `exportSvg()`, `exportPdf()`, `exportPng()`, and `buildFrame()`) and implement `Disposable` (`using`). Non-Cartesian circular/flow/hierarchical/calendar charts (`PieChart`, `RadarChart`, `PolarChart`, `SmithChart`, `FunnelChart`, `WindRoseChart`, `SunburstChart`, `SankeyChart`, `TreemapChart`, `CalendarHeatmapChart`) accept `RadialChartConfig`.

| # | Class | C++ Kernel | Constructor |
| :---: | :--- | :--- | :--- |
| 1 | [`LineChart`](#linechart) | `CP_CHART_LINE` | `new LineChart(runtime, config?)` |
| 2 | [`ScatterChart`](#scatterchart) | `CP_CHART_SCATTER` | `new ScatterChart(runtime, config?)` |
| 3 | [`ColumnChart`](#columnchart--barchart) | `CP_CHART_COLUMN` | `new ColumnChart(runtime, config?, options?)` |
| 4 | [`BarChart`](#columnchart--barchart) | `CP_CHART_BAR` | `new BarChart(runtime, config?, options?)` |
| 5 | [`ComboChart`](#combochart) | `CP_CHART_COMBO` | `new ComboChart(runtime, config?, columnStackMode?)` |
| 6 | [`CandlestickChart`](#candlestickchart) | `CP_CHART_CANDLESTICK` | `new CandlestickChart(runtime, config?, options?)` |
| 7 | [`PieChart`](#piechart) | `CP_CHART_PIE` | `new PieChart(runtime, config?, options?)` |
| 8 | [`HeatmapChart`](#heatmapchart) | `CP_CHART_HEATMAP` | `new HeatmapChart(runtime, config?, options?)` |
| 9 | [`HistogramChart`](#histogramchart) | `CP_CHART_HISTOGRAM` | `new HistogramChart(runtime, config?, options?)` |
| 10 | [`LiveTelemetryChart`](#livetelemetrychart) | `CP_CHART_LINE` + SPSC | `new LiveTelemetryChart(runtime, config?, seriesSpec?, queueCapacity?)` |

---

## `LineChart`

- `addSeries(spec: LineSeriesSpec, points?: Point2DInput): number`
- `updateSeriesData(seriesIndex: number, points: Point2DInput): this`
- `pushLiveSample(seriesIndex: number, x: number, y: number): this`
- `pushLiveSamples(seriesIndex: number, points: Point2DInput): this`
- `drainTelemetryQueue(seriesIndex: number, queue: SpscTelemetryQueue, maxBatch?: number, scratch?: Float64Array): number`
- `resetLiveSessionYBounds(): this`
- `setSeriesVisible(seriesIndex: number, visible: boolean): this`
- `clearSeries(): this`
- `hitTest(viewport: Viewport, cursorPos: ScreenPoint, maxRadiusPx?: number): LineHitResult | null`
- `findNearestPoint(viewport: Viewport, cursorPos: ScreenPoint, maxRadiusPx?: number): LineHitResult | null`

---

## `LiveTelemetryChart`

Extends `LineChart` with an owned `SpscTelemetryQueue`:

- `telemetryQueue: SpscTelemetryQueue`
- `streamSeriesIndex: number`
- `pushSample(x: number, y: number): boolean`
- `pushBatch(points: Point2DInput): number`
- `flushQueue(maxBatch?: number): number`

---

## `ScatterChart`

- `addSeries(spec: ScatterSeriesSpec, points?: Point2DInput): number`
- `updateSeriesData(seriesIndex: number, points: Point2DInput): this`
- `setSeriesVisible(seriesIndex: number, visible: boolean): this`
- `clearSeries(): this`

---

## `ColumnChart` & `BarChart`

Both extend `CategoricalBarColumnChart`:

- `setCategories(categories: readonly string[]): this`
- `setOptions(options: BarColumnOptions): this`
- `addSeries(spec: CategoricalSeriesSpec): number`
- `updateSeriesValues(seriesIndex: number, values: readonly number[] | Float64Array): this`
- `setSeriesVisible(seriesIndex: number, visible: boolean): this`

---

## `ComboChart`

- `setCategories(categories: readonly string[]): this`
- `addColumnSeries(spec: CategoricalSeriesSpec): number`
- `addLineSeries(spec: ComboLineSeriesSpec): number`

---

## `CandlestickChart`

- `setOptions(options: CandlestickOptions): this`
- `setSamples(samples: readonly OhlcSample[]): this`
- `appendSample(sample: OhlcSample): this`
- `updateLastSample(sample: OhlcSample): this`

---

## `PieChart`

- `setOptions(options: PieChartOptions): this`
- `addSlice(slice: PieSliceSpec): number`
- `setSlices(slices: readonly PieSliceSpec[]): this`
- `setSliceVisible(sliceIndex: number, visible: boolean): this`

---

## `HeatmapChart`

- `static samplePalette(runtime: ChartplusRuntime, palette: CpHeatmapPalette, normalizedT: number): Required<ColorRgba>`
- `setOptions(options: HeatmapOptions): this`
- `setMatrix(rows: number, cols: number, rowMajorValues: readonly number[] | Float64Array): this`
- `setCellValue(row: number, col: number, value: number): this`
- `setColumnLabels(labels: readonly string[]): this`
- `setRowLabels(labels: readonly string[]): this`

---

## `HistogramChart`

- `setOptions(options: HistogramOptions): this`
- `setSamples(samples: readonly number[] | Float64Array): this`
- `appendSample(sample: number): this`
- `appendSamples(samples: readonly number[] | Float64Array): this`
- `getBins(): HistogramBin[]`
