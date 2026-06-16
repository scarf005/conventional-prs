import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import deno from "@deno/vite-plugin"
import preact from "@preact/preset-vite"
import { defineConfig } from "vite"
import wasm from "vite-plugin-wasm"

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  base: "./",
  build: {
    target: "esnext",
  },
  plugins: [deno(), wasm(), preact()],
  server: {
    fs: {
      allow: [root, resolve(root, "..")],
    },
  },
})
