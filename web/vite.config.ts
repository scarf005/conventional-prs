import deno from "@deno/vite-plugin"
import preact from "@preact/preset-vite"
import { defineConfig } from "vite"
import wasm from "vite-plugin-wasm"

export default defineConfig({
  base: "./",
  build: {
    target: "esnext",
  },
  plugins: [deno(), wasm(), preact()],
})
