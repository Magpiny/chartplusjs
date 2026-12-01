// src/types/wasm-dist.d.ts
// SPDX-License-Identifier: Apache-2.0

declare module "*/wasm-dist/chartplus_wasm.js" {
    import type { EmscriptenModuleFactory } from "../abi/exports.js";
    const createChartplusWasm: EmscriptenModuleFactory;
    export default createChartplusWasm;
}
