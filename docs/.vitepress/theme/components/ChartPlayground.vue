<!--
  @file docs/.vitepress/theme/components/ChartPlayground.vue
  @description Live interactive 7-chart WebAssembly playground embedded in the
               ChartplusJS VitePress documentation with real-time data, color,
               theme, 2D/3D controls, and one-click SVG/PNG/PDF/Clipboard export.
  @author Magpiny <magpinytech@gmail.com>
  @license Apache-2.0
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useData, withBase } from "vitepress";

type ChartTab = "line" | "column" | "pie" | "candlestick" | "heatmap" | "sunburst" | "treemap";
type ThemeKey = "midnight-pro" | "clinical-light" | "nordic-slate" | "terminal-amber";

const { isDark } = useData();

const activeChart = ref<ChartTab>("line");
const theme = ref<ThemeKey>(isDark.value ? "midnight-pro" : "clinical-light");
const is3D = ref(false);
const depth3D = ref(16);
const showGrid = ref(true);
const showLegend = ref(true);

// Color controls
const primaryColor = ref("#38bdf8");
const secondaryColor = ref("#fbbf24");

// 1. Line & Area controls
const linePointCount = ref(400);
const lineAmplitude = ref(35);
const lineFrequency = ref(3);
const lineAreaFill = ref(true);
const lineShowMarkers = ref(false);

// 2. Column / Bar controls
const barHorizontal = ref(false);
const barStacked = ref(false);
const barSeriesA = ref("42, 68, 54, 86, 73, 95");
const barSeriesB = ref("28, 39, 44, 52, 61, 58");

// 3. Pie / Doughnut controls
const pieInnerRatio = ref(0.5);
const pieExplodeFirst = ref(true);
const pieValues = ref("44, 28, 16, 12");

// 4. Candlestick / OHLC controls
const candleCount = ref(14);
const candleVolatility = ref(4.5);
const candleOhlcBars = ref(false);
const candleSeed = ref(7);

// 5. Heatmap controls
const heatmapPalette = ref<"viridis" | "plasma" | "thermal" | "diverging">("viridis");
const heatmapGridSize = ref(6);
const heatmapShowValues = ref(true);

// 6. Sunburst controls
const sunburstInnerRatio = ref(0.22);
const sunburstShowLabels = ref(true);
const sunburstComputeVals = ref("46, 34, 18");
const sunburstStorageVals = ref("32, 24, 12");
const sunburstNetworkVals = ref("22, 16");

// 7. Treemap controls
const treemapShowHeaders = ref(true);
const treemapShowLabels = ref(true);
const treemapShowValues = ref(true);
const treemapPadding = ref(3);
const treemapAgriVals = ref("38, 31, 14, 11");
const treemapEnergyVals = ref("45, 26, 17, 8");
const treemapServiceVals = ref("34, 28, 19, 12");

const canvasEl = ref<HTMLCanvasElement | null>(null);
const loading = ref(true);
const errorMsg = ref<string | null>(null);
const compileTimeMs = ref<string>("—");
const exportStatus = ref<string>("");

// Loaded dynamically on the client only (SSR-safe for VitePress static builds)
type ChartplusModule = typeof import("../../../../dist/index.js");
let cp: ChartplusModule | null = null;
let runtime: InstanceType<ChartplusModule["ChartplusRuntime"]> | null = null;
let currentChart: InstanceType<ChartplusModule["ChartBase"]> | null = null;
let currentHost: InstanceType<ChartplusModule["ChartCanvasHost"]> | null = null;

function parseNumberList(raw: string, fallback: number[]): number[] {
    const parsed = raw
        .split(",")
        .map((s) => Number.parseFloat(s.trim()))
        .filter((n) => Number.isFinite(n));
    return parsed.length > 0 ? parsed : fallback;
}

function disposeActiveChart(): void {
    currentHost?.dispose();
    currentHost = null;
    currentChart?.dispose();
    currentChart = null;
}

function rebuildChart(): void {
    if (!cp || !runtime || !canvasEl.value) {
        return;
    }

    errorMsg.value = null;
    disposeActiveChart();

    const t0 = performance.now();

    try {
        const baseConfig = {
            themePreset: theme.value,
            showGrid: showGrid.value,
            showLegend: showLegend.value,
            projection3d: {
                dimension: is3D.value ? cp.CpRenderDimension.DIM_3D : cp.CpRenderDimension.DIM_2D,
                depthPixels: depth3D.value,
                angleDeg: 35,
            },
        };

        if (activeChart.value === "line") {
            const chart = new cp.LineChart(runtime, {
                ...baseConfig,
                title: "Interactive Signal & Area Explorer",
                subtitle: `${linePointCount.value.toLocaleString()} points compiled in WebAssembly`,
                xAxisTitle: "Sample Index",
                yAxisTitle: "Amplitude",
            });

            const count = Math.max(10, Math.min(25000, linePointCount.value));
            const ptsA = new Float64Array(count * 2);
            const ptsB = new Float64Array(count * 2);
            const amp = lineAmplitude.value;
            const freq = lineFrequency.value;

            for (let i = 0; i < count; ++i) {
                const t = (i / Math.max(1, count - 1)) * Math.PI * 2 * freq;
                ptsA[i * 2] = i;
                ptsA[i * 2 + 1] = 50 + Math.sin(t) * amp + Math.cos(t * 2.3) * (amp * 0.25);
                ptsB[i * 2] = i;
                ptsB[i * 2 + 1] = 45 + Math.cos(t * 0.85) * (amp * 0.72);
            }

            chart.addSeries(
                {
                    name: "Primary Wave",
                    color: primaryColor.value,
                    mode: lineAreaFill.value
                        ? cp.CpLineSeriesMode.AREA_FILLED
                        : cp.CpLineSeriesMode.LINE_ONLY,
                    lineWidth: 2.2,
                    showMarkers: lineShowMarkers.value,
                    decimation: cp.CpDecimationAlgorithm.LTTB,
                    maxRenderPoints: 2000,
                },
                ptsA,
            );
            chart.addSeries(
                {
                    name: "Reference Wave",
                    color: secondaryColor.value,
                    mode: cp.CpLineSeriesMode.LINE_ONLY,
                    dashStyle: cp.CpLineDashStyle.DASHED,
                    lineWidth: 2.0,
                    showMarkers: false,
                    decimation: cp.CpDecimationAlgorithm.LTTB,
                    maxRenderPoints: 2000,
                },
                ptsB,
            );

            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart, {
                hoverCrosshair: true,
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });
        } else if (activeChart.value === "column") {
            const valsA = parseNumberList(barSeriesA.value, [42, 68, 54, 86, 73, 95]);
            const valsB = parseNumberList(barSeriesB.value, [28, 39, 44, 52, 61, 58]);
            const len = Math.max(valsA.length, valsB.length);
            const paddedA = Array.from({ length: len }, (_, i) => valsA[i] ?? 0);
            const paddedB = Array.from({ length: len }, (_, i) => valsB[i] ?? 0);
            const categories = Array.from({ length: len }, (_, i) => `Q${i + 1}`);

            const opts = {
                stackMode: barStacked.value
                    ? cp.CpCategoricalStackMode.STACKED
                    : cp.CpCategoricalStackMode.GROUPED,
                showCategoryLabels: true,
                showValueLabels: true,
            };

            const chart = barHorizontal.value
                ? new cp.BarChart(
                      runtime,
                      {
                          ...baseConfig,
                          title: "Horizontal Bar Comparison",
                          xAxisTitle: "Score / Volume",
                          yAxisTitle: "Quarter",
                      },
                      opts,
                  )
                : new cp.ColumnChart(
                      runtime,
                      {
                          ...baseConfig,
                          title: "Vertical Column Comparison",
                          xAxisTitle: "Quarter",
                          yAxisTitle: "Score / Volume",
                      },
                      opts,
                  );

            chart.setCategories(categories);
            chart.addSeries({ name: "Series A", color: primaryColor.value, values: paddedA });
            chart.addSeries({ name: "Series B", color: secondaryColor.value, values: paddedB });

            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart, {
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });
        } else if (activeChart.value === "pie") {
            const vals = parseNumberList(pieValues.value, [44, 28, 16, 12]).map((v) =>
                Math.max(0.1, v),
            );
            const palette = [
                primaryColor.value,
                secondaryColor.value,
                "#818cf8",
                "#2dd4bf",
                "#f472b6",
                "#34d399",
            ];
            const labels = [
                "Training",
                "Inference",
                "Pipelines",
                "Analytics",
                "Storage",
                "Edge",
            ];

            const chart = new cp.PieChart(
                runtime,
                {
                    ...baseConfig,
                    title: pieInnerRatio.value > 0 ? "Annular Doughnut Breakdown" : "Radial Pie Breakdown",
                    subtitle: "Click any legend entry to toggle slices & recalculate percentages",
                },
                {
                    innerRadiusRatio: pieInnerRatio.value,
                    startAngleDeg: -90,
                    explodeOffsetPx: 14,
                    extrudeDepthPx: is3D.value ? depth3D.value : 0,
                    showSliceLabels: true,
                    showPercentages: true,
                },
            );

            chart.setSlices(
                vals.map((value, i) => ({
                    label: labels[i] ?? `Slice ${i + 1}`,
                    value,
                    color: palette[i % palette.length]!,
                    exploded: pieExplodeFirst.value && i === 0,
                })),
            );

            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart, {
                onLegendClick: (sliceIdx, nextVisible) => {
                    chart.setSliceVisible(sliceIdx, nextVisible);
                },
            });
        } else if (activeChart.value === "candlestick") {
            const chart = new cp.CandlestickChart(
                runtime,
                {
                    ...baseConfig,
                    title: "Intraday OHLC / Candlestick Explorer",
                    subtitle: "Price-invariant validated candles in 2D or 3D",
                    xAxisTitle: "Session",
                    yAxisTitle: "Price ($)",
                    showLegend: false,
                },
                {
                    style: candleOhlcBars.value
                        ? cp.CpCandleStyle.OHLC_BAR
                        : cp.CpCandleStyle.CANDLESTICK,
                    bodyWidthRatio: 0.62,
                    wickWidthPx: 1.8,
                    showCategoryLabels: true,
                    bullishColor: primaryColor.value,
                    bearishColor: secondaryColor.value,
                },
            );

            const samples: { open: number; high: number; low: number; close: number; label: string }[] = [];
            let price = 180;
            let s = candleSeed.value * 9301 + 49297;
            const rand = () => {
                s = (s * 1664525 + 1013904223) >>> 0;
                return s / 0x100000000;
            };
            const vol = candleVolatility.value;
            for (let i = 0; i < candleCount.value; ++i) {
                const open = price;
                const move = (rand() - 0.47) * vol * 2.2;
                const close = Math.max(20, open + move);
                const high = Math.max(open, close) + rand() * vol;
                const low = Math.max(5, Math.min(open, close) - rand() * vol);
                samples.push({
                    label: `S${i + 1}`,
                    open: Number(open.toFixed(2)),
                    high: Number(high.toFixed(2)),
                    low: Number(low.toFixed(2)),
                    close: Number(close.toFixed(2)),
                });
                price = close;
            }

            chart.setSamples(samples);
            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart);
        } else if (activeChart.value === "heatmap") {
            const n = heatmapGridSize.value;
            const chart = new cp.HeatmapChart(
                runtime,
                {
                    ...baseConfig,
                    title: `${n}×${n} Scientific Matrix Heatmap`,
                    subtitle: "Perceptual scientific color ramps + 3D prism height extrusion",
                    xAxisTitle: "Column",
                    yAxisTitle: "Row",
                    showLegend: false,
                },
                {
                    palette: heatmapPalette.value,
                    cellGapPx: 2,
                    showAxisLabels: true,
                    showCellValues: heatmapShowValues.value && !is3D.value,
                    valuePrecision: 1,
                },
            );

            const rowLabels = Array.from({ length: n }, (_, r) => `R${r + 1}`);
            const colLabels = Array.from({ length: n }, (_, c) => `C${c + 1}`);
            const matrix = new Float64Array(n * n);
            for (let r = 0; r < n; ++r) {
                for (let c = 0; c < n; ++c) {
                    const dx = c - (n - 1) / 2;
                    const dy = r - (n - 1) / 2;
                    matrix[r * n + c] = 50 + 38 * Math.exp(-(dx * dx + dy * dy) / (n * 0.9)) + Math.sin(r + c) * 10;
                }
            }

            chart.setRowLabels(rowLabels);
            chart.setColumnLabels(colLabels);
            chart.setMatrix(n, n, matrix);

            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart);
        } else if (activeChart.value === "sunburst") {
            const chart = new cp.SunburstChart(
                runtime,
                {
                    ...baseConfig,
                    title: "Hierarchical Cloud Spend Sunburst",
                    subtitle: "Click any legend branch to toggle visibility live",
                },
                sunburstInnerRatio.value,
                sunburstShowLabels.value,
            );

            const compute = parseNumberList(sunburstComputeVals.value, [46, 34, 18]).map((v) =>
                Math.max(0.1, v),
            );
            const storage = parseNumberList(sunburstStorageVals.value, [32, 24, 12]).map((v) =>
                Math.max(0.1, v),
            );
            const network = parseNumberList(sunburstNetworkVals.value, [22, 16]).map((v) =>
                Math.max(0.1, v),
            );

            chart.addNode({ id: "compute", label: "Compute", color: primaryColor.value });
            chart.addNode({ id: "storage", label: "Storage", color: secondaryColor.value });
            chart.addNode({ id: "network", label: "Network", color: "#34d399" });

            const computeLabels = ["Kubernetes", "GPU ML", "Functions", "Batch", "Edge"];
            compute.forEach((value, idx) => {
                chart.addNode({
                    id: `compute_${idx}`,
                    parentId: "compute",
                    label: computeLabels[idx] ?? `Node ${idx + 1}`,
                    value,
                });
            });

            const storageLabels = ["Object", "NVMe", "Archive", "Snapshots", "Cache"];
            storage.forEach((value, idx) => {
                chart.addNode({
                    id: `storage_${idx}`,
                    parentId: "storage",
                    label: storageLabels[idx] ?? `Tier ${idx + 1}`,
                    value,
                });
            });

            const networkLabels = ["CDN", "Egress", "Ingress", "DNS"];
            network.forEach((value, idx) => {
                chart.addNode({
                    id: `network_${idx}`,
                    parentId: "network",
                    label: networkLabels[idx] ?? `Link ${idx + 1}`,
                    value,
                });
            });

            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart);
        } else if (activeChart.value === "treemap") {
            const chart = new cp.TreemapChart(
                runtime,
                {
                    ...baseConfig,
                    title: "Regional Sector Output Treemap",
                    subtitle: "Agriculture, clean energy & digital services — click legend to filter",
                },
                {
                    outerPaddingPx: treemapPadding.value + 2,
                    innerPaddingPx: treemapPadding.value,
                    showGroupHeaders: treemapShowHeaders.value,
                    showLabels: treemapShowLabels.value,
                    showValues: treemapShowValues.value,
                },
            );

            const agri = parseNumberList(treemapAgriVals.value, [38, 31, 14, 11]).map((v) =>
                Math.max(0.1, v),
            );
            const energy = parseNumberList(treemapEnergyVals.value, [45, 26, 17, 8]).map((v) =>
                Math.max(0.1, v),
            );
            const services = parseNumberList(treemapServiceVals.value, [34, 28, 19, 12]).map((v) =>
                Math.max(0.1, v),
            );

            const nodes: Array<{
                id: string;
                parentId?: string;
                label: string;
                value?: number;
                color?: string;
            }> = [
                { id: "agri", label: "Agriculture", color: "#22c55e" },
                { id: "energy", label: "Clean Energy", color: primaryColor.value },
                { id: "services", label: "Services & Tech", color: secondaryColor.value },
            ];

            const agriLabels = ["Tea", "Horticulture", "Coffee", "Avocado", "Dairy"];
            agri.forEach((value, idx) => {
                nodes.push({
                    id: `agri_${idx}`,
                    parentId: "agri",
                    label: agriLabels[idx] ?? `Crop ${idx + 1}`,
                    value,
                });
            });

            const energyLabels = ["Geothermal", "Hydropower", "Wind", "Solar", "Biomass"];
            energy.forEach((value, idx) => {
                nodes.push({
                    id: `energy_${idx}`,
                    parentId: "energy",
                    label: energyLabels[idx] ?? `Source ${idx + 1}`,
                    value,
                });
            });

            const serviceLabels = ["Mobile Money", "Tourism", "Logistics", "AgTech", "BPO"];
            services.forEach((value, idx) => {
                nodes.push({
                    id: `service_${idx}`,
                    parentId: "services",
                    label: serviceLabels[idx] ?? `Sector ${idx + 1}`,
                    value,
                });
            });

            chart.setNodes(nodes);
            currentChart = chart;
            currentHost = new cp.ChartCanvasHost(canvasEl.value, chart);
        }

        const elapsed = performance.now() - t0;
        compileTimeMs.value = `${elapsed.toFixed(2)} ms`;
    } catch (err) {
        errorMsg.value = err instanceof Error ? err.message : String(err);
    }
}

function handleExport(kind: "svg" | "png" | "pdf"): void {
    if (!cp || !currentChart) return;
    const vp = { width: 1200, height: 675 };
    try {
        if (kind === "svg") {
            cp.downloadSvg(currentChart, vp, `chartplus-${activeChart.value}.svg`, {
                svgResponsive: true,
            });
            exportStatus.value = "Downloaded vector SVG";
        } else if (kind === "png") {
            cp.downloadPng(currentChart, vp, `chartplus-${activeChart.value}-2x.png`, {
                scale: 2,
            });
            exportStatus.value = "Downloaded 2x Retina PNG";
        } else {
            cp.downloadPdf(currentChart, vp, `chartplus-${activeChart.value}.pdf`, {
                title: `ChartplusJS ${activeChart.value} playground export`,
            });
            exportStatus.value = "Downloaded vector PDF";
        }
    } catch (err) {
        exportStatus.value = `Export failed: ${err instanceof Error ? err.message : String(err)}`;
    }
}

async function handleCopyClipboard(): Promise<void> {
    if (!cp || !currentChart) return;
    try {
        const format = await cp.copyChartToClipboard(
            currentChart,
            { width: 1200, height: 675 },
            { scale: 2 },
        );
        exportStatus.value = `Copied ${format.toUpperCase()} to clipboard!`;
    } catch (err) {
        exportStatus.value = `Clipboard error: ${err instanceof Error ? err.message : String(err)}`;
    }
}

function resetDefaults(): void {
    theme.value = isDark.value ? "midnight-pro" : "clinical-light";
    is3D.value = false;
    depth3D.value = 16;
    showGrid.value = true;
    showLegend.value = true;
    primaryColor.value = "#38bdf8";
    secondaryColor.value = "#fbbf24";
    linePointCount.value = 400;
    lineAmplitude.value = 35;
    lineFrequency.value = 3;
    lineAreaFill.value = true;
    lineShowMarkers.value = false;
    barHorizontal.value = false;
    barStacked.value = false;
    barSeriesA.value = "42, 68, 54, 86, 73, 95";
    barSeriesB.value = "28, 39, 44, 52, 61, 58";
    pieInnerRatio.value = 0.5;
    pieExplodeFirst.value = true;
    pieValues.value = "44, 28, 16, 12";
    candleCount.value = 14;
    candleVolatility.value = 4.5;
    candleOhlcBars.value = false;
    candleSeed.value = 7;
    heatmapPalette.value = "viridis";
    heatmapGridSize.value = 6;
    heatmapShowValues.value = true;
    sunburstInnerRatio.value = 0.22;
    sunburstShowLabels.value = true;
    sunburstComputeVals.value = "46, 34, 18";
    sunburstStorageVals.value = "32, 24, 12";
    sunburstNetworkVals.value = "22, 16";
    treemapShowHeaders.value = true;
    treemapShowLabels.value = true;
    treemapShowValues.value = true;
    treemapPadding.value = 3;
    treemapAgriVals.value = "38, 31, 14, 11";
    treemapEnergyVals.value = "45, 26, 17, 8";
    treemapServiceVals.value = "34, 28, 19, 12";
    exportStatus.value = "Reset controls to defaults";
}

// Automatically switch chart theme when user toggles site Dark/Light mode
watch(isDark, (dark) => {
    if (dark && theme.value === "clinical-light") {
        theme.value = "midnight-pro";
    } else if (!dark && theme.value === "midnight-pro") {
        theme.value = "clinical-light";
    }
});

onMounted(async () => {
    try {
        cp = await import("chartplusjs");
        const wasmUrl = withBase("/wasm/chartplus_wasm.wasm");
        runtime = await cp.initChartplus({ wasmUrl });
        loading.value = false;
        rebuildChart();
    } catch (err) {
        loading.value = false;
        errorMsg.value = `Failed to initialize WebAssembly engine: ${
            err instanceof Error ? err.message : String(err)
        }`;
    }
});

watch(
    [
        activeChart,
        theme,
        is3D,
        depth3D,
        showGrid,
        showLegend,
        primaryColor,
        secondaryColor,
        linePointCount,
        lineAmplitude,
        lineFrequency,
        lineAreaFill,
        lineShowMarkers,
        barHorizontal,
        barStacked,
        barSeriesA,
        barSeriesB,
        pieInnerRatio,
        pieExplodeFirst,
        pieValues,
        candleCount,
        candleVolatility,
        candleOhlcBars,
        candleSeed,
        heatmapPalette,
        heatmapGridSize,
        heatmapShowValues,
        sunburstInnerRatio,
        sunburstShowLabels,
        sunburstComputeVals,
        sunburstStorageVals,
        sunburstNetworkVals,
        treemapShowHeaders,
        treemapShowLabels,
        treemapShowValues,
        treemapPadding,
        treemapAgriVals,
        treemapEnergyVals,
        treemapServiceVals,
    ],
    () => {
        if (!loading.value) {
            rebuildChart();
        }
    },
);

onBeforeUnmount(() => {
    disposeActiveChart();
});
</script>

<template>
    <div class="cp-pg">
        <!-- Chart Selector Tabs -->
        <div class="cp-pg-tabs" role="tablist" aria-label="Chart Type">
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'line'"
                :class="['cp-pg-tab', { active: activeChart === 'line' }]"
                @click="activeChart = 'line'"
            >
                1. Line &amp; Area
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'column'"
                :class="['cp-pg-tab', { active: activeChart === 'column' }]"
                @click="activeChart = 'column'"
            >
                2. Column &amp; Bar
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'pie'"
                :class="['cp-pg-tab', { active: activeChart === 'pie' }]"
                @click="activeChart = 'pie'"
            >
                3. Pie &amp; Doughnut
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'candlestick'"
                :class="['cp-pg-tab', { active: activeChart === 'candlestick' }]"
                @click="activeChart = 'candlestick'"
            >
                4. Candlestick &amp; OHLC
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'heatmap'"
                :class="['cp-pg-tab', { active: activeChart === 'heatmap' }]"
                @click="activeChart = 'heatmap'"
            >
                5. Matrix Heatmap
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'sunburst'"
                :class="['cp-pg-tab', { active: activeChart === 'sunburst' }]"
                @click="activeChart = 'sunburst'"
            >
                6. Sunburst
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeChart === 'treemap'"
                :class="['cp-pg-tab', { active: activeChart === 'treemap' }]"
                @click="activeChart = 'treemap'"
            >
                7. Treemap
            </button>
        </div>

        <div class="cp-pg-layout">
            <!-- Controls Sidebar -->
            <aside class="cp-pg-controls">
                <h3>Appearance &amp; 3D</h3>

                <label class="cp-pg-field">
                    <span>Theme Preset</span>
                    <select v-model="theme">
                        <option value="midnight-pro">Midnight Pro</option>
                        <option value="clinical-light">Clinical Light</option>
                        <option value="nordic-slate">Nordic Slate</option>
                        <option value="terminal-amber">Terminal Amber</option>
                    </select>
                </label>

                <div class="cp-pg-row">
                    <label class="cp-pg-color">
                        <span>Primary</span>
                        <input v-model="primaryColor" type="color" />
                    </label>
                    <label class="cp-pg-color">
                        <span>Secondary</span>
                        <input v-model="secondaryColor" type="color" />
                    </label>
                </div>

                <div class="cp-pg-toggles">
                    <label><input v-model="is3D" type="checkbox" /> 3D Extrusion</label>
                    <label><input v-model="showGrid" type="checkbox" /> Gridlines</label>
                    <label><input v-model="showLegend" type="checkbox" /> Legend</label>
                </div>

                <label v-if="is3D" class="cp-pg-field">
                    <span>3D Depth: {{ depth3D }} px</span>
                    <input v-model.number="depth3D" type="range" min="4" max="36" step="1" />
                </label>

                <hr />
                <h3>Chart Data &amp; Options</h3>

                <!-- 1. Line Controls -->
                <template v-if="activeChart === 'line'">
                    <label class="cp-pg-field">
                        <span>Sample Points: {{ linePointCount.toLocaleString() }}</span>
                        <input v-model.number="linePointCount" type="range" min="20" max="20000" step="20" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Wave Amplitude: {{ lineAmplitude }}</span>
                        <input v-model.number="lineAmplitude" type="range" min="5" max="80" step="1" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Cycles / Frequency: {{ lineFrequency }}</span>
                        <input v-model.number="lineFrequency" type="range" min="1" max="12" step="1" />
                    </label>
                    <div class="cp-pg-toggles">
                        <label><input v-model="lineAreaFill" type="checkbox" /> Area Fill</label>
                        <label><input v-model="lineShowMarkers" type="checkbox" /> Markers</label>
                    </div>
                </template>

                <!-- 2. Column / Bar Controls -->
                <template v-else-if="activeChart === 'column'">
                    <div class="cp-pg-toggles">
                        <label><input v-model="barHorizontal" type="checkbox" /> Horizontal Bars</label>
                        <label><input v-model="barStacked" type="checkbox" /> Stacked</label>
                    </div>
                    <label class="cp-pg-field">
                        <span>Series A (comma-separated)</span>
                        <input v-model="barSeriesA" type="text" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Series B (comma-separated)</span>
                        <input v-model="barSeriesB" type="text" />
                    </label>
                </template>

                <!-- 3. Pie / Doughnut Controls -->
                <template v-else-if="activeChart === 'pie'">
                    <label class="cp-pg-field">
                        <span>Doughnut Cutout: {{ Math.round(pieInnerRatio * 100) }}%</span>
                        <input v-model.number="pieInnerRatio" type="range" min="0" max="0.75" step="0.05" />
                    </label>
                    <div class="cp-pg-toggles">
                        <label><input v-model="pieExplodeFirst" type="checkbox" /> Explode Top Slice</label>
                    </div>
                    <label class="cp-pg-field">
                        <span>Slice Values (comma-separated)</span>
                        <input v-model="pieValues" type="text" />
                    </label>
                </template>

                <!-- 4. Candlestick Controls -->
                <template v-else-if="activeChart === 'candlestick'">
                    <label class="cp-pg-field">
                        <span>Sessions: {{ candleCount }}</span>
                        <input v-model.number="candleCount" type="range" min="6" max="40" step="1" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Volatility: {{ candleVolatility.toFixed(1) }}</span>
                        <input v-model.number="candleVolatility" type="range" min="1" max="12" step="0.5" />
                    </label>
                    <div class="cp-pg-toggles">
                        <label><input v-model="candleOhlcBars" type="checkbox" /> Classic OHLC Tick Bars</label>
                    </div>
                    <button type="button" class="cp-pg-btn" @click="candleSeed++">
                        Generate New Market Session
                    </button>
                </template>

                <!-- 5. Heatmap Controls -->
                <template v-else-if="activeChart === 'heatmap'">
                    <label class="cp-pg-field">
                        <span>Scientific Palette</span>
                        <select v-model="heatmapPalette">
                            <option value="viridis">Viridis</option>
                            <option value="plasma">Plasma</option>
                            <option value="thermal">Thermal</option>
                            <option value="diverging">Diverging Cool-Warm</option>
                        </select>
                    </label>
                    <label class="cp-pg-field">
                        <span>Matrix Size: {{ heatmapGridSize }}×{{ heatmapGridSize }}</span>
                        <input v-model.number="heatmapGridSize" type="range" min="3" max="12" step="1" />
                    </label>
                    <div class="cp-pg-toggles">
                        <label><input v-model="heatmapShowValues" type="checkbox" /> Cell Values (2D)</label>
                    </div>
                </template>

                <!-- 6. Sunburst Controls -->
                <template v-else-if="activeChart === 'sunburst'">
                    <label class="cp-pg-field">
                        <span>Inner Cutout: {{ Math.round(sunburstInnerRatio * 100) }}%</span>
                        <input v-model.number="sunburstInnerRatio" type="range" min="0" max="0.45" step="0.02" />
                    </label>
                    <div class="cp-pg-toggles">
                        <label><input v-model="sunburstShowLabels" type="checkbox" /> Ring Labels</label>
                    </div>
                    <label class="cp-pg-field">
                        <span>Compute Children</span>
                        <input v-model="sunburstComputeVals" type="text" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Storage Children</span>
                        <input v-model="sunburstStorageVals" type="text" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Network Children</span>
                        <input v-model="sunburstNetworkVals" type="text" />
                    </label>
                </template>

                <!-- 7. Treemap Controls -->
                <template v-else-if="activeChart === 'treemap'">
                    <label class="cp-pg-field">
                        <span>Tile Padding: {{ treemapPadding }} px</span>
                        <input v-model.number="treemapPadding" type="range" min="1" max="8" step="1" />
                    </label>
                    <div class="cp-pg-toggles">
                        <label><input v-model="treemapShowHeaders" type="checkbox" /> Group Headers</label>
                        <label><input v-model="treemapShowLabels" type="checkbox" /> Labels</label>
                        <label><input v-model="treemapShowValues" type="checkbox" /> Values</label>
                    </div>
                    <label class="cp-pg-field">
                        <span>Agriculture (Tea, Horti, Coffee, Avocado)</span>
                        <input v-model="treemapAgriVals" type="text" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Clean Energy (Geo, Hydro, Wind, Solar)</span>
                        <input v-model="treemapEnergyVals" type="text" />
                    </label>
                    <label class="cp-pg-field">
                        <span>Services (Mobile Money, Tourism, Logistics, AgTech)</span>
                        <input v-model="treemapServiceVals" type="text" />
                    </label>
                </template>
            </aside>

            <!-- Live Canvas Stage -->
            <div class="cp-pg-stage">
                <div class="cp-pg-toolbar">
                    <span class="cp-pg-metric">WASM Frame: <strong>{{ compileTimeMs }}</strong></span>
                    <div class="cp-pg-exports">
                        <button type="button" class="cp-pg-btn-sm" @click="resetDefaults">Reset</button>
                        <button type="button" class="cp-pg-btn-sm" @click="handleExport('svg')">SVG</button>
                        <button type="button" class="cp-pg-btn-sm" @click="handleExport('png')">2x PNG</button>
                        <button type="button" class="cp-pg-btn-sm" @click="handleExport('pdf')">PDF</button>
                        <button type="button" class="cp-pg-btn-sm" @click="handleCopyClipboard">Copy</button>
                    </div>
                </div>

                <div class="cp-pg-canvas-wrap">
                    <div v-if="loading" class="cp-pg-status">Loading WebAssembly engine...</div>
                    <div v-if="errorMsg" class="cp-pg-error">{{ errorMsg }}</div>
                    <canvas ref="canvasEl" class="cp-pg-canvas" />
                </div>

                <p v-if="exportStatus" class="cp-pg-export-msg">{{ exportStatus }}</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.cp-pg {
    margin: 20px 0 36px;
}

.cp-pg-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 16px;
}

.cp-pg-tab {
    padding: 8px 14px;
    border-radius: 999px;
    border: 1px solid var(--vp-c-border);
    background: var(--vp-c-bg-soft);
    color: var(--vp-c-text-1);
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s ease;
}

.cp-pg-tab:hover {
    border-color: var(--vp-c-brand-1);
    color: var(--vp-c-brand-1);
}

.cp-pg-tab.active {
    background: var(--vp-c-brand-1);
    border-color: var(--vp-c-brand-1);
    color: #060f1f;
}

.cp-pg-layout {
    display: grid;
    grid-template-columns: minmax(260px, 310px) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
}

.cp-pg-controls {
    background: var(--vp-c-bg-soft);
    border: 1px solid var(--vp-c-border);
    border-radius: 14px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.cp-pg-controls h3 {
    margin: 0;
    font-size: 0.92rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--vp-c-brand-1);
}

.cp-pg-controls hr {
    border: none;
    border-top: 1px solid var(--vp-c-divider);
    margin: 4px 0;
}

.cp-pg-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 0.85rem;
    color: var(--vp-c-text-2);
}

.cp-pg-field select,
.cp-pg-field input[type="text"] {
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--vp-c-border);
    background: var(--vp-c-bg);
    color: var(--vp-c-text-1);
    font-size: 0.86rem;
}

.cp-pg-row {
    display: flex;
    gap: 12px;
}

.cp-pg-color {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--vp-c-border);
    background: var(--vp-c-bg);
    font-size: 0.82rem;
    color: var(--vp-c-text-2);
}

.cp-pg-color input[type="color"] {
    width: 28px;
    height: 24px;
    border: none;
    background: transparent;
    cursor: pointer;
}

.cp-pg-toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 14px;
    font-size: 0.85rem;
    color: var(--vp-c-text-1);
}

.cp-pg-toggles label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
}

.cp-pg-stage {
    background: var(--vp-c-bg-soft);
    border: 1px solid var(--vp-c-border);
    border-radius: 14px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.cp-pg-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}

.cp-pg-metric {
    font-size: 0.85rem;
    color: var(--vp-c-text-2);
}

.cp-pg-exports {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.cp-pg-btn,
.cp-pg-btn-sm {
    padding: 7px 12px;
    border-radius: 8px;
    border: 1px solid var(--vp-c-border);
    background: var(--vp-c-bg);
    color: var(--vp-c-text-1);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;
}

.cp-pg-btn:hover,
.cp-pg-btn-sm:hover {
    border-color: var(--vp-c-brand-1);
    color: var(--vp-c-brand-1);
}

.cp-pg-canvas-wrap {
    position: relative;
    width: 100%;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid rgba(56, 189, 248, 0.22);
}

.cp-pg-canvas {
    width: 100%;
    height: clamp(420px, 58vh, 720px);
    display: block;
}

.cp-pg-status,
.cp-pg-error {
    padding: 12px;
    font-size: 0.9rem;
}

.cp-pg-error {
    color: #ef4444;
}

.cp-pg-export-msg {
    margin: 0;
    font-size: 0.84rem;
    color: var(--vp-c-brand-1);
}

@media (max-width: 900px) {
    .cp-pg-layout {
        grid-template-columns: 1fr;
    }
}
</style>
