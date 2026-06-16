import { assertEquals, assertStringIncludes } from "jsr:@std/assert"
import {
  createPlaygroundState,
  DEFAULT_INPUT,
  DEFAULT_OPTIONS,
} from "./playground.ts"

Deno.test("validates signal-backed playground input", () => {
  const state = createPlaygroundState()

  assertEquals(state.input.value, DEFAULT_INPUT)
  assertEquals(state.options.value, DEFAULT_OPTIONS)
  assertEquals(state.valid.value, true)
  assertEquals(state.report.value, "")

  state.input.value = "fature(web) add typo"

  assertEquals(state.valid.value, false)
  assertStringIncludes(state.report.value, "'fature' is not a valid type")
  assertStringIncludes(state.reportHtml.value, "report-error")
})

Deno.test("supports playground options", () => {
  const state = createPlaygroundState()

  state.input.value = "fature(web): add typo"
  state.options.value = JSON.stringify({ verbose: false, color: false })

  assertEquals(
    state.report.value,
    'type: Invalid commit type "fature". Expected one of: feat, fix, docs, test, chore.',
  )
  assertEquals(state.reportHtml.value.includes("report-error"), false)
})
