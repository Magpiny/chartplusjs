# 10 kHz+ Real-Time Telemetry

For high-frequency telemetry (oscilloscopes, ECG/EEG traces, market depth, or industrial sensors), use `LiveTelemetryChart` or pair `LineChart` (`CpChartScaleMode.LIVE_SLIDING`) with `SpscTelemetryQueue`.

```typescript
import {
    ChartCanvasHost,
    CpChartScaleMode,
    CpLiveWindowMode,
    LiveTelemetryChart,
    loadChartplus,
} from "chartplusjs";

const runtime = await loadChartplus();

const chart = new LiveTelemetryChart(
    runtime,
    {
        title: "Live Accelerometer (10 kHz)",
        scaleMode: CpChartScaleMode.LIVE_SLIDING,
        liveStreamConfig: {
            windowMode: CpLiveWindowMode.SLIDING_DURATION,
            windowDuration: 5.0, // 5-second rolling window
            yHeadroomRatio: 0.12,
            includeZeroOrigin: true,
        },
    },
    {
        name: "Z-Axis (g)",
        maxRetainedSamples: 100_000,
    },
    65_536,
);

const host = new ChartCanvasHost(document.querySelector("#live-canvas")!, chart, {
    onBeforeRender: () => {
        chart.flushQueue(4096);
    },
});
host.startLiveLoop();

// Producer callback (e.g., WebSocket / WebWorker batch arrival)
function onSensorPacket(interleavedXy: Float64Array): void {
    chart.pushBatch(interleavedXy);
}
```
