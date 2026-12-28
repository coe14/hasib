import { statSync } from "node:fs";
import { defineConfig } from "vite";

const emblem = new URL("./public/brand/hasib-logo-ar.png", import.meta.url);

export default defineConfig({
  define: {
    "import.meta.env.HASIB_EMBLEM": Boolean(statSync(emblem, { throwIfNoEntry: false })?.size)
  },
  server: { proxy: { "/api": "http://127.0.0.1:3000" } }
});
