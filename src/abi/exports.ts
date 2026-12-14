/**
 * @file src/abi/exports.ts
 * @description TypeScript declarations for the compiled Emscripten WebAssembly C ABI
 *              exports produced by `chartplus_wasm` (v0.2.4, 33 charts + SVG/PDF/PNG export).
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

/**
 * Low-level WebAssembly linear memory views and C FFI exports exposed by `chartplus_wasm.js`.
 */
export interface ChartplusWasmExports {
    readonly HEAP8: Int8Array;
    readonly HEAPU8: Uint8Array;
    readonly HEAP16: Int16Array;
    readonly HEAPU16: Uint16Array;
    readonly HEAP32: Int32Array;
    readonly HEAPU32: Uint32Array;
    readonly HEAPF64: Float64Array;

    UTF8ToString(ptr: number, maxBytesToRead?: number): string;
    stringToUTF8(str: string, outPtr: number, maxBytesToWrite: number): void;
    lengthBytesUTF8(str: string): number;

    _malloc(size: number): number;
    _free(ptr: number): void;

    // Status & error diagnostics
    _CpStatusToString(status: number): number;
    _CpGetLastErrorMessage(): number;
    _CpClearLastError(): void;

    // Telemetry queues & ring buffers
    _CpSpscQueueCreate(capacity: number, outQueuePtr: number): number;
    _CpSpscQueueDestroy(queue: number): void;
    _CpSpscQueueTryPush(queue: number, pointPtr: number): number;
    _CpSpscQueueTryPop(queue: number, outPointPtr: number): number;
    _CpSpscQueueDrainTo(
        queue: number,
        outBufPtr: number,
        maxCount: number,
        outDrainedPtr: number,
    ): number;
    _CpSpscQueueReadAvailable(queue: number): number;
    _CpSpscQueueWriteAvailable(queue: number): number;
    _CpSpscQueueReset(queue: number): void;

    _CpRingBufferCreate(capacity: number, policy: number, outBufPtr: number): number;
    _CpRingBufferDestroy(buf: number): void;
    _CpRingBufferTryPush(buf: number, pointPtr: number): number;
    _CpRingBufferCopySnapshotTo(
        buf: number,
        outDestPtr: number,
        destCap: number,
        outWrittenPtr: number,
    ): number;
    _CpRingBufferSize(buf: number): number;
    _CpRingBufferCapacity(buf: number): number;
    _CpRingBufferClear(buf: number): void;

    // Compiled FrameList command stream
    _CpFrameListCreate(viewportPtr: number, outFrameListPtr: number): number;
    _CpFrameListDestroy(frameList: number): void;
    _CpFrameListReserve(
        frameList: number,
        cmdCap: number,
        ptCap: number,
        txtCap: number,
    ): number;
    _CpFrameListReset(frameList: number, viewportPtr: number): number;
    _CpFrameListGetCommands(frameList: number, outCmdsPtr: number, outCountPtr: number): number;
    _CpFrameListGetPointArena(frameList: number, outPtsPtr: number, outCountPtr: number): number;
    _CpFrameListGetTextArena(frameList: number, outBytesPtr: number, outLenPtr: number): number;
    _CpFrameListGetFrameIndex(frameList: number): bigint | number;

    // Polymorphic ChartBase operations
    _CpChartDestroy(chart: number): void;
    _CpChartGetType(chart: number, outTypePtr: number): number;
    _CpChartHasCartesianAxes(chart: number, outHasAxesPtr: number): number;
    _CpChartSetLegendItemVisible(chart: number, itemIdx: number, visible: number): number;
    _CpChartSetConfig(chart: number, configPtr: number): number;
    _CpChartSetHoverOverlay(chart: number, overlayPtr: number): number;
    _CpChartClearHoverOverlay(chart: number): number;
    _CpChartGetPrimaryDataBounds(
        chart: number,
        outHasBoundsPtr: number,
        outBoundsPtr: number,
    ): number;
    _CpChartBuildFrame(chart: number, viewportPtr: number, outFrameList: number): number;
    _CpChartComputeLegendItems(
        chart: number,
        viewportPtr: number,
        outItemsPtr: number,
        itemCap: number,
        outCountPtr: number,
    ): number;
    _CpChartClearData(chart: number): number;

    // Decimation & statistics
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

    // Core 10 charts
    _CpChartLineCreate(configPtr: number, outChartPtr: number): number;
    _CpChartLineAddSeries(
        chart: number,
        specPtr: number,
        ptsPtr: number,
        ptCount: number,
        outSeriesIdxPtr: number,
    ): number;
    _CpChartLineUpdateSeriesData(
        chart: number,
        seriesIdx: number,
        ptsPtr: number,
        ptCount: number,
    ): number;
    _CpChartLinePushLiveSample(chart: number, seriesIdx: number, pointPtr: number): number;
    _CpChartLinePushLiveSamples(
        chart: number,
        seriesIdx: number,
        ptsPtr: number,
        ptCount: number,
    ): number;
    _CpChartLineResetLiveSessionYBounds(chart: number): number;
    _CpChartLineSetSeriesVisible(chart: number, seriesIdx: number, visible: number): number;
    _CpChartLineClearSeries(chart: number): number;
    _CpChartLineFindNearestPoint(
        chart: number,
        viewportPtr: number,
        cursorPtr: number,
        maxRadiusPx: number,
        outFoundPtr: number,
        outHitPtr: number,
    ): number;

    _CpChartScatterCreate(configPtr: number, outChartPtr: number): number;
    _CpChartScatterAddSeries(
        chart: number,
        specPtr: number,
        ptsPtr: number,
        ptCount: number,
        outSeriesIdxPtr: number,
    ): number;
    _CpChartScatterUpdateSeriesData(
        chart: number,
        seriesIdx: number,
        ptsPtr: number,
        ptCount: number,
    ): number;
    _CpChartScatterSetSeriesVisible(chart: number, seriesIdx: number, visible: number): number;
    _CpChartScatterClearSeries(chart: number): number;

    _CpChartColumnCreate(configPtr: number, optionsPtr: number, outChartPtr: number): number;
    _CpChartBarCreate(configPtr: number, optionsPtr: number, outChartPtr: number): number;
    _CpChartBarColumnSetOptions(chart: number, optionsPtr: number): number;
    _CpChartCategoricalSetCategories(chart: number, catsPtr: number, count: number): number;
    _CpChartBarColumnAddSeries(chart: number, specPtr: number, outSeriesIdxPtr: number): number;
    _CpChartBarColumnUpdateSeriesValues(
        chart: number,
        seriesIdx: number,
        valsPtr: number,
        count: number,
    ): number;
    _CpChartBarColumnSetSeriesVisible(chart: number, seriesIdx: number, visible: number): number;

    _CpChartComboCreate(configPtr: number, stackMode: number, outChartPtr: number): number;
    _CpChartComboAddColumnSeries(chart: number, specPtr: number, outSeriesIdxPtr: number): number;
    _CpChartComboAddLineSeries(chart: number, specPtr: number, outSeriesIdxPtr: number): number;

    _CpChartCandlestickCreate(configPtr: number, optionsPtr: number, outChartPtr: number): number;
    _CpChartCandlestickSetOptions(chart: number, optionsPtr: number): number;
    _CpChartCandlestickSetSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartCandlestickAppendSample(chart: number, samplePtr: number): number;
    _CpChartCandlestickUpdateLastSample(chart: number, samplePtr: number): number;

    _CpChartPieCreate(configPtr: number, optionsPtr: number, outChartPtr: number): number;
    _CpChartPieSetOptions(chart: number, optionsPtr: number): number;
    _CpChartPieAddSlice(chart: number, slicePtr: number, outSliceIdxPtr: number): number;
    _CpChartPieSetSlices(chart: number, slicesPtr: number, count: number): number;
    _CpChartPieSetSliceVisible(chart: number, sliceIdx: number, visible: number): number;

    _CpChartHeatmapCreate(configPtr: number, optionsPtr: number, outChartPtr: number): number;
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

    _CpChartHistogramCreate(configPtr: number, optionsPtr: number, outChartPtr: number): number;
    _CpChartHistogramSetOptions(chart: number, optionsPtr: number): number;
    _CpChartHistogramSetSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartHistogramAppendSample(chart: number, sample: number): number;
    _CpChartHistogramAppendSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartHistogramGetBins(
        chart: number,
        outBinsPtr: number,
        binCap: number,
        outCountPtr: number,
    ): number;

    // SVG / PDF / PNG export & TrueType font C FFI
    _CpFontFaceCreateFromMemory(ttfBytesPtr: number, byteLen: number, outFontPtr: number): number;
    _CpFontFaceDestroy(font: number): void;
    _CpExportBufferGetData(buffer: number): number;
    _CpExportBufferGetSize(buffer: number): number;
    _CpExportBufferDestroy(buffer: number): void;
    _CpExportFrameToSvg(frame: number, optionsPtr: number, outBufferPtr: number): number;
    _CpExportFrameToPdf(frame: number, optionsPtr: number, outBufferPtr: number): number;
    _CpExportFrameToPng(frame: number, optionsPtr: number, outBufferPtr: number): number;
    _CpPdfDocumentCreate(optionsPtr: number, outDocPtr: number): number;
    _CpPdfDocumentAddFrame(doc: number, frame: number): number;
    _CpPdfDocumentFinalize(doc: number, outBufferPtr: number): number;
    _CpPdfDocumentDestroy(doc: number): void;

    // Extended 17 charts & ChartComposite C FFI
    _CpChartHeikinAshiCreate(configPtr: number, outChartPtr: number): number;
    _CpChartHeikinAshiSetSamples(chart: number, samplesPtr: number, count: number): number;
    _CpChartRenkoCreate(configPtr: number, brickSize: number, outChartPtr: number): number;
    _CpChartRenkoSetPrices(chart: number, pricesPtr: number, count: number): number;
    _CpChartKagiCreate(
        configPtr: number,
        usePercentage: number,
        reversalValue: number,
        outChartPtr: number,
    ): number;
    _CpChartKagiSetPrices(chart: number, pricesPtr: number, count: number): number;
    _CpChartVolumeProfileCreate(
        configPtr: number,
        rowCount: number,
        valueAreaRatio: number,
        outChartPtr: number,
    ): number;
    _CpChartVolumeProfileSetBars(chart: number, barsPtr: number, count: number): number;
    _CpChartBoxWhiskerCreate(
        configPtr: number,
        notched: number,
        showOutliers: number,
        outChartPtr: number,
    ): number;
    _CpWasmBoxWhiskerAddGroup(
        chart: number,
        labelPtr: number,
        samplesPtr: number,
        count: number,
        hasColor: number,
        packedRgba: number,
    ): number;
    _CpChartViolinCreate(configPtr: number, showInnerBox: number, outChartPtr: number): number;
    _CpWasmViolinAddGroup(
        chart: number,
        labelPtr: number,
        samplesPtr: number,
        count: number,
        hasColor: number,
        packedRgba: number,
    ): number;
    _CpChartBubbleCreate(
        configPtr: number,
        minRadiusPx: number,
        maxRadiusPx: number,
        outChartPtr: number,
    ): number;
    _CpWasmBubbleAddSeries(
        chart: number,
        namePtr: number,
        pointsPtr: number,
        count: number,
        hasColor: number,
        packedRgba: number,
        outSeriesIdxPtr: number,
    ): number;
    _CpChartContourCreate(
        configPtr: number,
        levelCount: number,
        renderMode: number,
        outChartPtr: number,
    ): number;
    _CpChartContourSetUniformGrid(
        chart: number,
        rows: number,
        cols: number,
        xMin: number,
        xMax: number,
        yMin: number,
        yMax: number,
        valuesPtr: number,
        valueCount: number,
    ): number;
    _CpChartErrorBarCreate(configPtr: number, outChartPtr: number): number;
    _CpWasmErrorBarAddSeries(
        chart: number,
        namePtr: number,
        pointsPtr: number,
        count: number,
        connectLine: number,
        showConfidenceBand: number,
        hasColor: number,
        packedRgba: number,
        outSeriesIdxPtr: number,
    ): number;
    _CpChartHorizonCreate(
        configPtr: number,
        bandCount: number,
        baseline: number,
        outChartPtr: number,
    ): number;
    _CpChartHorizonAddSeries(
        chart: number,
        namePtr: number,
        pointsPtr: number,
        count: number,
        outLaneIdxPtr: number,
    ): number;
    _CpChartRadarCreate(
        configPtr: number,
        circleGrid: number,
        ringCount: number,
        outChartPtr: number,
    ): number;
    _CpChartRadarSetAxes(
        chart: number,
        labelsPtr: number,
        minValsPtr: number,
        maxValsPtr: number,
        count: number,
    ): number;
    _CpWasmRadarAddSeries(
        chart: number,
        namePtr: number,
        valuesPtr: number,
        count: number,
        fillArea: number,
        hasColor: number,
        packedRgba: number,
        outSeriesIdxPtr: number,
    ): number;
    _CpChartGanttCreate(configPtr: number, showProgressFill: number, outChartPtr: number): number;
    _CpWasmGanttAddTask(
        chart: number,
        labelPtr: number,
        groupPtr: number,
        startVal: number,
        endVal: number,
        progress: number,
        isMilestone: number,
        hasColor: number,
        packedRgba: number,
        outTaskIdxPtr: number,
    ): number;
    _CpChartWaterfallCreate(
        configPtr: number,
        showConnectors: number,
        outChartPtr: number,
    ): number;
    _CpWasmWaterfallAddStep(
        chart: number,
        labelPtr: number,
        value: number,
        kind: number,
        hasColor: number,
        packedRgba: number,
    ): number;
    _CpChartPolarCreate(
        configPtr: number,
        useRadians: number,
        clockwise: number,
        outChartPtr: number,
    ): number;
    _CpWasmPolarAddSeries(
        chart: number,
        namePtr: number,
        pointsPtr: number,
        count: number,
        closeLoop: number,
        fillArea: number,
        hasColor: number,
        packedRgba: number,
        outSeriesIdxPtr: number,
    ): number;
    _CpChartSmithCreate(configPtr: number, outChartPtr: number): number;
    _CpWasmSmithAddTrace(
        chart: number,
        namePtr: number,
        inputMode: number,
        pointsPtr: number,
        count: number,
        showMarkers: number,
        hasColor: number,
        packedRgba: number,
        outTraceIdxPtr: number,
    ): number;
    _CpChartFunnelCreate(configPtr: number, stepped: number, outChartPtr: number): number;
    _CpWasmFunnelAddStage(
        chart: number,
        labelPtr: number,
        value: number,
        hasColor: number,
        packedRgba: number,
    ): number;
    _CpChartCompositeCreate(configPtr: number, outChartPtr: number): number;
    _CpChartCompositeAddLayer(
        composite: number,
        layerChart: number,
        yAxis: number,
        outLayerIdxPtr: number,
    ): number;
    _CpChartCompositeSetLayerVisible(
        composite: number,
        layerIdx: number,
        visible: number,
    ): number;
    _CpChartCompositeClearLayers(composite: number): number;
    _CpChartWindRoseCreate(
        configPtr: number,
        sectorCount: number,
        calmRadiusRatio: number,
        outChartPtr: number,
    ): number;
    _CpWasmWindRoseAddBand(
        chart: number,
        namePtr: number,
        sectorValuesPtr: number,
        count: number,
        hasColor: number,
        packedRgba: number,
        outBandIdxPtr: number,
    ): number;
    _CpChartSunburstCreate(
        configPtr: number,
        innerRadiusRatio: number,
        showLabels: number,
        outChartPtr: number,
    ): number;
    _CpWasmSunburstAddNode(
        chart: number,
        nodeIdPtr: number,
        parentIdPtr: number,
        labelPtr: number,
        value: number,
        hasColor: number,
        packedRgba: number,
        outNodeIdxPtr: number,
    ): number;
    _CpChartSunburstSetNodeVisible(chart: number, nodeIdx: number, visible: number): number;
    _CpCheckAbiCompatibility(
        expectedMajor: number,
        expectedMinor: number,
        expectedStructAbi: number,
    ): number;
    _CpGetAbiCapabilities(outCapsPtr: number): number;
    _CpWasmSankeyCreate(
        configPtr: number,
        nodeWidthPx: number,
        nodePaddingPx: number,
        linkOpacity: number,
        curvature: number,
        layoutIterations: number,
        colorMode: number,
        showLabels: number,
        showValues: number,
        outChartPtr: number,
    ): number;
    _CpWasmSankeyAddNode(
        chart: number,
        idPtr: number,
        labelPtr: number,
        hasLayer: number,
        layer: number,
        hasColor: number,
        packedRgba: number,
        visible: number,
        outNodeIdxPtr: number,
    ): number;
    _CpWasmSankeyAddLink(
        chart: number,
        srcIdPtr: number,
        dstIdPtr: number,
        labelPtr: number,
        value: number,
        hasColor: number,
        packedRgba: number,
        visible: number,
        outLinkIdxPtr: number,
    ): number;
    _CpChartSankeySetNodeVisible(chart: number, nodeIdx: number, visible: number): number;
    _CpWasmTreemapCreate(
        configPtr: number,
        outerPaddingPx: number,
        innerPaddingPx: number,
        headerHeightPx: number,
        borderWidthPx: number,
        showGroupHeaders: number,
        showLabels: number,
        showValues: number,
        outChartPtr: number,
    ): number;
    _CpWasmTreemapAddNode(
        chart: number,
        idPtr: number,
        parentIdPtr: number,
        labelPtr: number,
        value: number,
        hasColor: number,
        packedRgba: number,
        visible: number,
        outNodeIdxPtr: number,
    ): number;
    _CpChartTreemapSetNodeVisible(chart: number, nodeIdx: number, visible: number): number;
    _CpWasmCalendarHeatmapCreate(
        configPtr: number,
        colorRamp: number,
        cellGapPx: number,
        weekStartsMonday: number,
        showMonthLabels: number,
        showWeekdayLabels: number,
        showEmptyDays: number,
        hasMinOverride: number,
        minOverride: number,
        hasMaxOverride: number,
        maxOverride: number,
        outChartPtr: number,
    ): number;
    _CpWasmCalendarHeatmapAddSample(
        chart: number,
        year: number,
        month: number,
        day: number,
        value: number,
    ): number;
    _CpWasmCalendarHeatmapSetSamples(
        chart: number,
        ymdTriplesPtr: number,
        valuesPtr: number,
        count: number,
    ): number;

    // WASM struct-return & ABI introspection bridge
    _CpWasmGetAbiVersion(outVersionPtr: number): void;
    _CpWasmDefaultMargins(outMarginsPtr: number): void;
    _CpWasmMakeViewport(w: number, h: number, outViewportPtr: number): void;
    _CpWasmDefaultChartConfig(outConfigPtr: number): void;
    _CpWasmDefaultExportOptions(outOptionsPtr: number): void;
    _CpWasmHeatmapSamplePalette(palette: number, normalizedT: number, outColorPtr: number): void;
    _CpWasmGetLayoutTableLength(): number;
    _CpWasmGetLayoutTable(outEntriesPtr: number, entryCap: number): number;
}

/**
 * Factory signature exported by Emscripten's ES6 modularized `chartplus_wasm.js`.
 */
export type EmscriptenModuleFactory = (
    moduleOverrides?: Record<string, unknown>,
) => Promise<ChartplusWasmExports>;

/** Alias matching upstream `chartplus/bindings/js` naming. */
export type WasmModuleFactory = EmscriptenModuleFactory;
