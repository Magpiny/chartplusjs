// demo/types.ts
// SPDX-License-Identifier: Apache-2.0

import type { ChartplusRuntime, CpRenderDimension, CpThemePreset } from "chartplusjs";

export interface DemoMountOptions {
    runtime: ChartplusRuntime;
    canvas: HTMLCanvasElement;
    theme: CpThemePreset;
    dimension: CpRenderDimension;
    onStatus?: (message: string) => void;
}

export interface DemoMountHandle {
    dispose(): void;
}

export interface ChartDemoEntry {
    id: string;
    label: string;
    file: string;
    mount(options: DemoMountOptions): DemoMountHandle;
}
