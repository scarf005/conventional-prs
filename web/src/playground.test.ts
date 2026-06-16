import { assertEquals, assertStringIncludes } from "jsr:@std/assert"
import { createPlaygroundState, DEFAULT_INPUT } from "./playground.ts"

Deno.test("validates signal-backed playground input", () => {
  const state = createPlaygroundState()

  assertEquals(state.input.value, DEFAULT_INPUT)
  assertEquals(state.valid.value, true)
  assertEquals(state.report.value, "")

  state.input.value = "fature(web) add typo"

  assertEquals(state.valid.value, false)
  assertStringIncludes(state.report.value, "'fature' is not a valid type")
})
