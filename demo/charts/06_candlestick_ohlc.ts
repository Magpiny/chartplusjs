// demo/charts/06_candlestick_ohlc.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: CandlestickChart (validated OHLC samples, 3D prisms, and updateLastSample)

import {
    CandlestickChart,
    ChartCanvasHost,
    CpCandleStyle,
    type OhlcSample,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountCandlestickOhlcDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new CandlestickChart(
        runtime,
        {
            title: "Equities Intraday OHLC",
            subtitle: "Validated Price Invariants & 3D Extruded Prisms",
            xAxisTitle: "Session",
            yAxisTitle: "Price (USD)",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            projection3d: { dimension, depthPixels: 18, angleDeg: 32 },
        },
        {
            style: CpCandleStyle.CANDLESTICK,
            bodyWidthRatio: 0.68,
            wickWidthPx: 1.6,
            hollowBullish: false,
            showCategoryLabels: true,
        },
    );

    const samples: OhlcSample[] = [];
    let price = 142.0;
    for (let i = 0; i < 36; ++i) {
        const open = price;
        const drift = Math.sin(i * 0.45) * 2.6 + Math.cos(i * 1.1) * 1.4;
        const close = Number((open + drift).toFixed(2));
        const high = Number((Math.max(open, close) + 1.2 + Math.abs(Math.sin(i)) * 1.5).toFixed(2));
        const low = Number((Math.min(open, close) - 1.1 - Math.abs(Math.cos(i)) * 1.4).toFixed(2));
        samples.push({ open, high, low, close, label: `D${i + 1}` });
        price = close;
    }

    chart.setSamples(samples);

    // Demonstrate live intra-period candle update on the latest bar
    const latest = samples[samples.length - 1]!;
    chart.updateLastSample({
        ...latest,
        close: Number((latest.close + 0.85).toFixed(2)),
        high: Number((Math.max(latest.high, latest.close + 1.25)).toFixed(2)),
    });

    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, { hoverCrosshair: true });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(`Candlestick OHLC (${samples.length} sessions) • rendered in ${elapsedMs.toFixed(2)} ms`);

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
