/**
 * @file docs/.vitepress/theme/index.ts
 * @description Custom VitePress theme entry registering ChartplusJS brand styles
 *              and the interactive `ChartPlayground` Vue component.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import ChartPlayground from "./components/ChartPlayground.vue";
import "./custom.css";

const theme: Theme = {
    extends: DefaultTheme,
    enhanceApp({ app }) {
        app.component("ChartPlayground", ChartPlayground);
    },
};

export default theme;
