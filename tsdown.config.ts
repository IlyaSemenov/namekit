import { defineConfig } from "tsdown"

export default defineConfig({
  entry: { index: "src/index.ts", locales: "src/locales/index.ts" },
  format: "esm",
  dts: true,
  exports: true,
  publint: true,
  attw: {
    profile: "esm-only",
  },
})
