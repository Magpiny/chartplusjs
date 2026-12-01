// demo/charts/10_live_telemetry.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: LiveTelemetryChart (1,000 Hz ECG waveform via lock-free C++23 SpscTelemetryQueue)

import {
    ChartCanvasHost,
    CpChartScaleMode,
    CpDecimationAlgorithm,
    CpLineSeriesMode,
    CpLiveWindowMode,
    LiveTelemetryChart,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

function evaluateEcgMv(sec: number): number {
    const phase = sec % 0.8;
    const p = 0.14 * Math.exp(-Math.pow((phase - 0.16) / 0.03, 2));
    const q = -0.18 * Math.exp(-Math.pow((phase - 0.27) / 0.012, 2));
    const r = 1.25 * Math.exp(-Math.pow((phase - 0.3) / 0.014, 2));
    const s = -0.32 * Math.exp(-Math.pow((phase - 0.33) / 0.014, 2));
    const tw = 0.28 * Math.exp(-Math.pow((phase - 0.52) / 0.055, 2));
    return p + q + r + s + tw + (Math.random() - 0.5) * 0.025;
}

export function mountLiveTelemetryDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new LiveTelemetryChart(
        runtime,
        {
            title: "ICU Bed 04 — Live ECG Lead II",
            subtitle: "1,000 Hz Real-Time Stream via Lock-Free C++23 SPSC Telemetry Queue",
            xAxisTitle: "Elapsed Time (s)",
            yAxisTitle: "Potential (mV)",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            highlightZeroOrigin: true,
            scaleMode: CpChartScaleMode.LIVE_SLIDING,
            liveStreamConfig: {
                windowMode: CpLiveWindowMode.SLIDING_DURATION,
                windowDuration: 4.0,
                yHeadroomRatio: 0.14,
                includeZeroOrigin: true,
                adaptiveGridDensity: true,
            },
            projection3d: { dimension, depthPixels: 18, angleDeg: 32 },
        },
        {
            name: "Lead II (mV)",
            color: hexToRgba("#22d3ee"),
            mode: CpLineSeriesMode.LINE_ONLY,
            decimation: CpDecimationAlgorithm.LTTB,
            maxRenderPoints: 2000,
            maxRetainedSamples: 65536,
            lineWidth: 2.2,
        },
        32768,
    );

    // Seed 1.0 s (1,000 samples) before first paint
    let t = 0.0;
    for (let i = 0; i < 1000; ++i) {
        t += 0.001;
        chart.pushSample(t, evaluateEcgMv(t));
    }
    chart.flushQueue(4096);

    let lastTick = performance.now();
    const host = new ChartCanvasHost(canvas, chart, {
        hoverCrosshair: true,
        onBeforeRender: () => {
            const now = performance.now();
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
            lastTick = now;
            const steps = Math.max(1, Math.round(dt * 1000));
            for (let i = 0; i < steps; ++i) {
                t += 0.001;
                chart.pushSample(t, evaluateEcgMv(t));
            }
            const t0 = performance.now();
            const drained = chart.flushQueue(4096);
            const flushMs = performance.now() - t0;
            onStatus?.(
                `Live ECG Stream: +${drained} samples/frame (t=${t.toFixed(1)} s) • SPSC flush: ${flushMs.toFixed(2)} ms`,
            );
        },
    });
    host.startLiveLoop();

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
