# 10 kHz+ Real-Time Telemetry in React

![Live Telemetry Stream](/showcase/live_telemetry.png)

When streaming high-frequency data (WebSockets, WebSerial sensors, audio/vibration telemetry, or live market ticks) into a React app, **never store 10,000 samples per second in React `useState`**—triggering React virtual-DOM re-renders at 10 kHz will freeze the browser.

Instead, let React render the `<canvas>` **once**, push incoming packets straight into `chartplusjs`'s wait-free C++23 **`SpscTelemetryQueue`** (`LiveTelemetryChart`), and let `ChartCanvasHost.startLiveLoop()` drain and paint at smooth 60/120 Hz!

---

## Complete React + WebSocket Live Telemetry Component

```tsx
// File: src/components/WebSocketTelemetryChart.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Connects a live data stream (WebSocket or high-rate timer) to a C++23
//          LiveTelemetryChart in React with Pause/Resume controls and zero React re-renders.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpChartScaleMode,
    CpDecimationAlgorithm,
    CpLineSeriesMode,
    CpLiveWindowMode,
    CpThemePreset,
    LiveTelemetryChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function WebSocketTelemetryChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            // 1. Allocate LiveTelemetryChart with a 65,536-slot wait-free SPSC queue
            const liveChart = new LiveTelemetryChart(
                runtime,
                {
                    title: "Live Vibration Telemetry (1 kHz)",
                    subtitle: "Sliding 5-Second Window + Non-Contracting Session Y-Envelope",
                    xAxisTitle: "Time (s)",
                    yAxisTitle: "Acceleration (g)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    scaleMode: CpChartScaleMode.LIVE_SLIDING,
                    liveStreamConfig: {
                        windowMode: CpLiveWindowMode.SLIDING_DURATION,
                        windowDuration: 5.0,
                        yHeadroomRatio: 0.12,
                        includeZeroOrigin: true,
                        adaptiveGridDensity: true,
                    },
                },
                {
                    name: "Sensor Z-Axis",
                    color: hexToRgba("#22d3ee"),
                    mode: CpLineSeriesMode.LINE_ONLY,
                    decimation: CpDecimationAlgorithm.LTTB,
                    maxRenderPoints: 2000,
                    maxRetainedSamples: 100_000,
                    lineWidth: 2.0,
                },
                65_536,
            );

            // 2. Simulate incoming sensor packets (replace with WebSocket onmessage in production)
            let elapsedSec = 0;
            const producerTimer = window.setInterval(() => {
                const batch = new Float64Array(40); // 20 [x, y] pairs every 20 ms = 1,000 Hz
                for (let i = 0; i < 20; i++) {
                    elapsedSec += 0.001;
                    batch[i * 2] = elapsedSec;
                    batch[i * 2 + 1] =
                        Math.sin(elapsedSec * 12) * 0.8 +
                        Math.cos(elapsedSec * 37) * 0.25 +
                        (Math.random() - 0.5) * 0.08;
                }
                liveChart.pushBatch(batch);
            }, 20);

            // 3. Flush SPSC queue inside C++23 immediately before each animation frame
            const host = new ChartCanvasHost(canvasRef.current, liveChart, {
                onBeforeRender: () => {
                    liveChart.flushQueue(8192);
                },
            });
            host.startLiveLoop();
            hostRef.current = host;

            cleanup = () => {
                window.clearInterval(producerTimer);
                hostRef.current = null;
                host.dispose();
                liveChart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    const togglePause = () => {
        const host = hostRef.current;
        if (!host) return;
        if (paused) {
            host.startLiveLoop();
            setPaused(false);
        } else {
            host.stopLiveLoop();
            setPaused(true);
        }
    };

    return (
        <div className="chart-card">
            <div>
                <button type="button" onClick={togglePause}>
                    {paused ? "Resume Live Display" : "Pause Live Display"}
                </button>
            </div>
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```
