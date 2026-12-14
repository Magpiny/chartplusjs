# Enums, Geometry Types & Color Helpers

## Color Utilities

```ts
import { hexToRgba, rgba, type ColorInput, type ColorRgba } from "chartplusjs";

const sky: Required<ColorRgba> = hexToRgba("#38bdf8");       // { r: 56, g: 189, b: 248, a: 255 }
const navyTranslucent = hexToRgba("#0b1d3a", 200);           // { r: 11, g: 29, b: 58, a: 200 }
const custom = rgba(14, 165, 233, 255);
```

---

## Enumerations

### `CpStatus`
`OK (0)`, `NULL_POINTER (1)`, `INVALID_ARGUMENT (2)`, `OUT_OF_RANGE (3)`, `NON_FINITE_DATA (4)`, `EMPTY_DATA (5)`, `GEOMETRY_ERROR (6)`, `RENDER_ERROR (7)`, `BUFFER_FULL (8)`, `BUFFER_EMPTY (9)`, `BUFFER_TOO_SMALL (10)`, `UNSUPPORTED_OPERATION (11)`, `OUT_OF_MEMORY (12)`, `INTERNAL_ERROR (13)`.

### `CpChartType`
`LINE (0)`, `SCATTER (1)`, `COLUMN (2)`, `BAR (3)`, `COMBO (4)`, `CANDLESTICK (5)`, `PIE (6)`, `HEATMAP (7)`, `HISTOGRAM (8)`, `HEIKIN_ASHI (9)`, `RENKO (10)`, `KAGI (11)`, `VOLUME_PROFILE (12)`, `BOX_WHISKER (13)`, `VIOLIN (14)`, `BUBBLE (15)`, `CONTOUR (16)`, `RADAR (17)`, `GANTT (18)`, `ERROR_BAR (19)`, `HORIZON (20)`, `WATERFALL (21)`, `POLAR (22)`, `SMITH (23)`, `FUNNEL (24)`, `COMPOSITE (25)`, `WIND_ROSE (26)`, `SUNBURST (27)`, `SANKEY (28)`, `TREEMAP (29)`, `CALENDAR_HEATMAP (30)`.

### `CpThemePreset`
`MIDNIGHT_PRO (0)`, `CLINICAL_LIGHT (1)`, `NORDIC_SLATE (2)`, `TERMINAL_AMBER (3)`.

### `CpRenderDimension`
`DIM_2D (0)`, `DIM_3D (1)`.

### `CpScaleType`
`LINEAR (0)`, `LOGARITHMIC (1)`.

### `CpChartScaleMode` & `CpLiveWindowMode`
- `CpChartScaleMode`: `STATIC_FIT (0)`, `LIVE_SLIDING (1)`
- `CpLiveWindowMode`: `SLIDING_DURATION (0)`, `SLIDING_SAMPLE_COUNT (1)`

### Series & Kernel Enums
- `CpDecimationAlgorithm`: `NONE (0)`, `LTTB (1)`, `MIN_MAX (2)`
- `CpLineSeriesMode`: `LINE_ONLY (0)`, `AREA_FILLED (1)`
- `CpLineDashStyle`: `SOLID (0)`, `DASHED (1)`, `DOTTED (2)`
- `CpCategoricalStackMode`: `GROUPED (0)`, `STACKED (1)`
- `CpCandleStyle`: `CANDLESTICK (0)`, `OHLC_BAR (1)`
- `CpHeatmapPalette`: `VIRIDIS (0)`, `PLASMA (1)`, `THERMAL (2)`, `DIVERGING_COOL_WARM (3)`
- `CpHistogramBinRule`: `STURGES (0)`, `SCOTT (1)`, `FREEDMAN_DIACONIS (2)`, `FIXED_COUNT (3)`
- `CpHistogramNormalization`: `COUNT (0)`, `PROBABILITY (1)`, `DENSITY (2)`
- `CpOverflowPolicy`: `OVERWRITE_OLDEST (0)`, `REJECT_NEW (1)`

### Low-Level Draw Stream Enums
- `CpDrawCommandType`: `CLEAR (0)`, `SET_CLIP (1)`, `RESET_CLIP (2)`, `DRAW_LINE (3)`, `DRAW_RECT (4)`, `DRAW_CIRCLE (5)`, `DRAW_POLYLINE (6)`, `DRAW_POLYGON (7)`, `DRAW_ARC_SECTOR (8)`, `DRAW_TEXT (9)`
- `CpFillMode`: `NONE (0)`, `SOLID (1)`
- `CpTextAlign`: `LEFT (0)`, `CENTER (1)`, `RIGHT (2)`
- `CpTextBaseline`: `TOP (0)`, `MIDDLE (1)`, `BOTTOM (2)`

---

## Core Geometry & Metadata Interfaces

```ts
export interface DataPoint2D { x: number; y: number; }
export type Point2DInput = readonly DataPoint2D[] | Float64Array;

export interface ScreenPoint { x: number; y: number; }
export interface RectBounds { left: number; top: number; width: number; height: number; }
export interface Margins { left?: number; right?: number; top?: number; bottom?: number; }

export interface Viewport {
    width?: number;
    height?: number;
    totalWidth?: number;
    totalHeight?: number;
    margins?: Margins;
}

export interface AbiVersion {
    major: number;
    minor: number;
    patch: number;
    structAbi: number;
}
```
