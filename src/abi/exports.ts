// src/abi/exports.ts
// SPDX-License-Identifier: Apache-2.0

export interface ChartplusWasmExports {
    HEAP8: Int8Array;
    HEAPU8: Uint8Array;
    HEAP16: Int16Array;
    HEAPU16: Uint16Array;
    HEAP32: Int32Array;
    HEAPU32: Uint32Array;
    HEAPF64: Float64Array;
    wasmMemory?: WebAssembly.Memory;
    wasmBinary?: Uint8Array;

    _malloc(size: number): number;
    _free(ptr: number): void;
    UTF8ToString(ptr: number, maxBytesToRead?: number): string;
    stringToUTF8(str: string, outPtr: number, maxBytesToWrite: number): void;
    lengthBytesUTF8(str: string): number;
    locateFile?(path: string, prefix: string): string;

    // Diagnostics
    _CpStatusToString(status: number): number;
    _CpGetLastErrorMessage(): number;
    _CpClearLastError(): void;

    // Wasm Bridge Struct-Return & Layout Helpers
    _CpWasmGetAbiVersion(outVersionPtr: number): void;
    _CpWasmDefaultMargins(outMarginsPtr: number): void;
    _CpWasmMakeViewport(totalWidth: number, totalHeight: number, outViewportPtr: number): void;
    _CpWasmDefaultChartConfig(outCfgPtr: number): void;
    _CpWasmHeatmapSamplePalette(palette: number, normalizedT: number, outColorPtr: number): void;
    _CpWasmGetLayoutTableLength(): number;
    _CpWasmGetLayoutTable(outArray: number, capacity: number): number;

    // Telemetry Queues & Ring Buffers
    _CpSpscQueueCreate(capacity: number, outPtr: number): number;
    _CpSpscQueueDestroy(queue: number): void;
    _CpSpscQueueTryPush(queue: number, ptPtr: number): number;
    _CpSpscQueueTryPop(queue: number, outPtPtr: number): number;
    _CpSpscQueueDrainTo(queue: number, outBufPtr: number, maxCount: number, outDrainedPtr: number): number;
    _CpSpscQueueReadAvailable(queue: number): number;
    _CpSpscQueueWriteAvailable(queue: number): number;
    _CpSpscQueueReset(queue: number): void;

    _CpRingBufferCreate(capacity: number, policy: number, outPtr: number): number;
    _CpRingBufferDestroy(buffer: number): void;
    _CpRingBufferTryPush(buffer: number, ptPtr: number): number;
    _CpRingBufferCopySnapshotTo(
        buffer: number,
        outDestPtr: number,
        destCap: number,
        outWrittenPtr: number,
    ): number;
    _CpRingBufferSize(buffer: number): number;
    _CpRingBufferCapacity(buffer: number): number;
    _CpRingBufferClear(buffer: number): void;

    // FrameList Arena
    _CpFrameListCreate(vpPtr: number, outPtr: number): number;
    _CpFrameListDestroy(frameList: number): void;
    _CpFrameListReserve(frameList: number, cmdCap: number, ptCap: number, txtCap: number): number;
    _CpFrameListReset(frameList: number, vpPtr: number): number;
    _CpFrameListGetCommands(frameList: number, outPtr: number, outCount: number): number;
    _CpFrameListGetPointArena(frameList: number, outPtr: number, outCount: number): number;
    _CpFrameListGetTextArena(frameList: number, outPtr: number, outLen: number): number;
    _CpFrameListGetFrameIndex(frameList: number): number | bigint;

    // Polymorphic Chart Operations
    _CpChartDestroy(chart: number): void;
    _CpChartGetType(chart: number, outType: number): number;
    _CpChartSetConfig(chart: number, configPtr: number): number;
    _CpChartSetHoverOverlay(chart: number, overlayPtr: number): number;
    _CpChartClearHoverOverlay(chart: number): number;
    _CpChartBuildFrame(chart: number, vpPtr: number, frameList: number): number;
    _CpChartComputeLegendItems(
        chart: number,
        vpPtr: number,
        outItems: number,
        itemCap: number,
        outCount: number,
    ): number;
    _CpChartClearData(chart: number): number;

    // Decimation & Summary Statistics
    _CpDecimateLttb(
        srcPtr: number,
        srcCount: number,
        dstPtr: number,
        dstCap: number,
        targetCount: number,
        outWrittenPtr: number,
    ): number;
    _CpDecimateMinMax(
        srcPtr: number,
        srcCount: number,
        dstPtr: number,
        dstCap: number,
        bucketCount: number,
        outWrittenPtr: number,
    ): number;
    _CpComputeSeriesStats(srcPtr: number, srcCount: number, outStatsPtr: number): number;

    // Line Chart
    _CpChartLineCreate(configPtr: number, outChart: number): number;
    _CpChartLineAddSeries(
        chart: number,
        specPtr: number,
        pointsPtr: number,
        pointCount: number,
        outSeriesIdx: number,
    ): number;
    _CpChartLineUpdateSeriesData(
        chart: number,
        seriesIdx: number,
        pointsPtr: number,
        pointCount: number,
    ): number;
    _CpChartLinePushLiveSample(chart: number, seriesIdx: number, ptPtr: number): number;
    _CpChartLinePushLiveSamples(
        chart: number,
        seriesIdx: number,
        pointsPtr: number,
        pointCount: number,
    ): number;
    _CpChartLineResetLiveSessionYBounds(chart: number): number;
    _CpChartLineSetSeriesVisible(chart: number, seriesIdx: number, visible: number): number;
    _CpChartLineClearSeries(chart: number): number;
    _CpChartLineFindNearestPoint(
        chart: number,
        vpPtr: number,
        cursorPtr: number,
        maxRadiusPx: number,
        outFound: number,
        outHit: number,
    ): number;

    // Scatter Chart
    _CpChartScatterCreate(configPtr: number, outChart: number): number;
    _CpChartScatterAddSeries(
        chart: number,
        specPtr: number,
        pointsPtr: number,
        pointCount: number,
        outSeriesIdx: number,
    ): number;
    _CpChartScatterUpdateSeriesData(
        chart: number,
        seriesIdx: number,
        pointsPtr: number,
        pointCount: number,
    ): number;
    _CpChartScatterSetSeriesVisible(chart: number, seriesIdx: number, visible: number): number;
    _CpChartScatterClearSeries(chart: number): number;

    // Column, Bar & Categorical Charts
    _CpChartColumnCreate(configPtr: number, optionsPtr: number, outChart: number): number;
    _CpChartBarCreate(configPtr: number, optionsPtr: number, outChart: number): number;
    _CpChartBarColumnSetOptions(chart: number, optionsPtr: number): number;
    _CpChartCategoricalSetCategories(chart: number, labelsPtr: number, count: number): number;
    _CpChartBarColumnAddSeries(chart: number, specPtr: number, outSeriesIdx: number): number;
    _CpChartBarColumnUpdateSeriesValues(
        chart: number,
        seriesIdx: number,
        valuesPtr: number,
        count: number,
    ): number;
    _CpChartBarColumnSetSeriesVisible(chart: number, seriesIdx: number, visible: number): number;

    // Combo Chart
    _CpChartComboCreate(configPtr: number, columnStackMode: number, outChart: number): number;
    _CpChartComboAddColumnSeries(chart: number, specPtr: number, outSeriesIdx: number): number;
    _CpChartComboAddLineSeries(chart: number, specPtr: number, outSeriesIdx: number): number;

    // Candlestick Chart
    _CpChartCandlestickCreate(configPtr: number, optionsPtr: number, outChart: number): number;
    _CpChartCandlestickSetOptions(chart: number, optionsPtr: number): number;
    _CpChartCandlestickSetSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartCandlestickAppendSample(chart: number, samplePtr: number): number;
    _CpChartCandlestickUpdateLastSample(chart: number, samplePtr: number): number;

    // Pie Chart
    _CpChartPieCreate(configPtr: number, optionsPtr: number, outChart: number): number;
    _CpChartPieSetOptions(chart: number, optionsPtr: number): number;
    _CpChartPieAddSlice(chart: number, slicePtr: number, outSliceIdx: number): number;
    _CpChartPieSetSlices(chart: number, slicesPtr: number, count: number): number;
    _CpChartPieSetSliceVisible(chart: number, sliceIdx: number, visible: number): number;

    // Heatmap Chart
    _CpChartHeatmapCreate(configPtr: number, optionsPtr: number, outChart: number): number;
    _CpChartHeatmapSetOptions(chart: number, optionsPtr: number): number;
    _CpChartHeatmapSetMatrix(
        chart: number,
        rows: number,
        cols: number,
        valuesPtr: number,
        valueCount: number,
    ): number;
    _CpChartHeatmapSetCellValue(chart: number, row: number, col: number, value: number): number;
    _CpChartHeatmapSetColumnLabels(chart: number, labelsPtr: number, count: number): number;
    _CpChartHeatmapSetRowLabels(chart: number, labelsPtr: number, count: number): number;

    // Histogram Chart
    _CpChartHistogramCreate(configPtr: number, optionsPtr: number, outChart: number): number;
    _CpChartHistogramSetOptions(chart: number, optionsPtr: number): number;
    _CpChartHistogramSetSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartHistogramAppendSample(chart: number, value: number): number;
    _CpChartHistogramAppendSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartHistogramGetBins(
        chart: number,
        outBinsPtr: number,
        binCap: number,
        outCount: number,
    ): number;
}

export type EmscriptenModuleFactory<
    TExports extends ChartplusWasmExports = ChartplusWasmExports,
> = (moduleOverrides?: Record<string, unknown>) => Promise<TExports>;
