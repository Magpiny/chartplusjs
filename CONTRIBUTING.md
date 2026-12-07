# Contributing to ChartplusJS

Thank you for contributing to `chartplusjs`!

Full contributor & maintainer documentation lives on our documentation site (and under [`docs/contributing/`](./docs/contributing/)):

1. **[Zero-GC WASM Architecture](./docs/contributing/architecture.md)** — Repository layout, 190-slot runtime struct introspection, nested-safe `ScratchArena`, binary `FrameList` command streams, and depth-1 module bundling.
2. **[Building & Syncing C++23 WASM](./docs/contributing/building-and-syncing-wasm.md)** — Compiling `chartplus_wasm` from [`Magpiny/chartplus`](https://github.com/Magpiny/chartplus) with Emscripten, `wasm32` C ABI pointer conventions, and running `npm run sync:wasm`.
3. **[Adding a New Chart or API](./docs/contributing/adding-a-chart-or-api.md)** — Step-by-step checklist for adding C ABI exports, `LayoutIdx` entries, marshaling writers, chart classes, tests, and demos.
4. **[Testing, CI/CD & Releasing](./docs/contributing/testing-and-releasing.md)** — Running Vitest ABI & cross-runtime consumer tests (`npm`, `pnpm`, `Bun`, `Deno`, `Vite`), GitHub Pages docs deployment, and npm OIDC Trusted Publishing.

## Quick Local Checklist

```bash
npm ci
npm run lint
npm run typecheck
npm run build
npm test
npm run demo:build
npm run docs:build
```

## Coding Standards

All TypeScript and JavaScript code in this repository follows **[CODING_GUIDELINES.md](./CODING_GUIDELINES.md)** (enforced via [`eslint.config.mjs`](./eslint.config.mjs) and [`tsconfig.json`](./tsconfig.json)):

- **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `verbatimModuleSyntax: true`, zero `any`, no `const enum`.
- **Zero hardcoded struct offsets:** Always query `runtime.layout[LayoutIdx.*]` rather than hardcoding C struct sizes or byte offsets.
- **Memory-growth safety:** Perform all `arena.writeUtf8()` / `arena.writeFloat64Array()` calls before caching `runtime.exports.HEAP*` typed array views.
- **Deterministic cleanup:** Every native handle wrapper must implement `.destroy()`, `.dispose()`, and `[Symbol.dispose]()` with a `FinalizationRegistry` safety net.
- **License header:** Include `// SPDX-License-Identifier: Apache-2.0` at the top of new source files.
