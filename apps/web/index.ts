import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/noto-serif-ethiopic";
import "@fontsource-variable/noto-sans-ethiopic";
import "@fontsource-variable/noto-naskh-arabic";
import "./styles.css";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.js";

const root = document.getElementById("root");
if (!root) throw new Error("Missing dashboard root");
createRoot(root).render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(App)));
