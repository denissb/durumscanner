import "@tamagui/core/reset.css";
// Registers the Inter @font-face families used by @durum/ui (see packages/ui
// tamagui.config.ts fonts override). Weights cover body + heading usage.
import "@tamagui/font-inter/css/400.css";
import "@tamagui/font-inter/css/500.css";
import "@tamagui/font-inter/css/600.css";
import "@tamagui/font-inter/css/700.css";

import React from "react";
import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";

import { config } from "@durum/ui";

import App from "./App";
import "./index.css";

// react-native-web's Animated engine (used by Tamagui's `transition` on web,
// e.g. the Switch.Thumb spring) calls bare `global.cancelAnimationFrame(...)`.
// Browsers don't define `global`, so alias it to the global object before any
// Animated value can detach (crash: "Uncaught ReferenceError: global is not
// defined" in _SpringAnimation.stop). Native RN defines `global` itself.
globalThis.global = globalThis;

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TamaguiProvider config={config} defaultTheme="dark">
      <App />
    </TamaguiProvider>
  </React.StrictMode>,
);