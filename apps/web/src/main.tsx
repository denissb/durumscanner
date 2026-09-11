import "@tamagui/core/reset.css";

import React from "react";
import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";

import { config } from "@durum/ui";

import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TamaguiProvider config={config} defaultTheme="dark">
      <App />
    </TamaguiProvider>
  </React.StrictMode>,
);