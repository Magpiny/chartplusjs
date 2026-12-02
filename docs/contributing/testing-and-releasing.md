# Testing, CI/CD & Releasing

## Local Verification Commands

Before opening a pull request, run the full local verification suite:

```bash
# 1. Strict TypeScript check (library src/ + all 10 demo files)
npm run typecheck

# 2. Bundle ESM (dist/index.js), CJS (dist/index.cjs), and .d.ts / .d.cts
npm run build

# 3. Run Vitest C ABI suite + packed tarball consumer compatibility suite
npm test

# 4. Build Vite 10-chart showcase demo & VitePress documentation site
npm run demo:build
npm run docs:build

# 5. Inspect exact npm tarball contents & byte size
npm pack --dry-run
```

---

## Test Architecture (`tests/`)

1. **`tests/abi_layout.test.ts`** — Verifies:
   - Loading both built `dist/index.js` (ESM) and `dist/index.cjs` (CJS) bundles.
   - All 190 `LayoutIdx` struct sizes & field offsets against the live C++23 WASM binary.
   - Frame generation, hit-testing, hover overlays, and legend geometry across all 10 chart families.
   - `SpscTelemetryQueue`, `RingBuffer`, `LiveTelemetryChart`, `decimateLttb`, `decimateMinMax`, and `computeSeriesStats`.
2. **`tests/package_consumers.test.ts`** — Packs a real `.tgz` tarball via `npm pack` into an isolated temporary directory and tests installing & executing it as an external consumer across **5 targets**:
   - **npm** (ESM, CJS, `wasmBinary`, `locateFile`, and `tsc` under both `Bundler` and `NodeNext` module resolution)
   - **Vite** (`vite build` with `chartplusjs/wasm?url` and emitted `.wasm` asset verification)
   - **pnpm** (`pnpm add <tgz>` + ESM & CJS execution)
   - **Bun** (`bun add <tgz>` + `bun run` execution)
   - **Deno** (`--node-modules-dir=manual` local tarball execution + `Deno.readFile` loader unit test)

> Locally, any uninstalled optional CLI (`pnpm`, `bun`, `deno`) skips gracefully. In GitHub Actions, `REQUIRE_ALL_RUNTIMES=1` enforces that **all 5** must be installed and pass.

---

## GitHub Actions Workflows (`.github/workflows/`)

| Workflow | Trigger | Purpose |
| :--- | :--- | :--- |
| **`ci.yml`** | Push to `main`, Pull Requests | Runs `typecheck`, `build`, `REQUIRE_ALL_RUNTIMES=1 npm test` (npm, pnpm, Bun, Deno, Vite), `docs:build`, `demo:build`, and `npm pack --dry-run`. |
| **`sync-core-wasm.yml`** | `repository_dispatch` (`core-wasm-updated`) or manual | Downloads new WASM artifacts from `Magpiny/chartplus`, verifies SHA-256 hashes, runs Vitest ABI checks, and commits updated `wasm-dist/`. |
| **`deploy-docs.yml`** | Push to `main` (`docs/**`), manual | Builds VitePress (`base: "/chartplusjs/"`) and deploys to GitHub Pages at `https://magpiny.github.io/chartplusjs/`. |
| **`release.yml`** | Tag push matching `v*` | Runs full 5-runtime verification, attaches `.tgz`, `.tar.gz`, `.zip`, and `SHA256SUMS.txt` + release notes to **GitHub Releases**, and publishes to **npm via OIDC Trusted Publishing** (`--provenance`). |

---

## Cutting a New Release (Maintainers)

`chartplusjs` uses **tokenless npm OIDC Trusted Publishing** linked to `Magpiny/chartplusjs` → `release.yml`:

```bash
# Bump version in package.json (patch | minor | major) and create git tag vX.Y.Z
npm version patch

# Push commit and tag to trigger release.yml
git push origin main --follow-tags
```

GitHub Actions will automatically verify all 5 runtimes, publish the GitHub Release with downloadable archives and checksums, and publish the new version to npm with cryptographic SLSA provenance.
