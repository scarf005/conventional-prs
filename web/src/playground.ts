import { batch, computed, signal } from "@preact/signals"
import * as pr from "@jsr/scarf__conventional-prs"

export const DEFAULT_INPUT = "feat(web): add playground"
export const DEFAULT_CONFIG = [
  'types: ["feat", "fix", "docs", "test", "chore"]',
  'scopes: ["web", "api", "cli"]',
].join("\n")

type SchemaResult =
  | { ok: true; schema: pr.ConfiguredSchema }
  | { ok: false; message: string }

const errorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message
  }
  return String(error)
}

const createSchema = (configText: string): SchemaResult => {
  try {
    return { ok: true, schema: pr.parseConfig(configText) }
  } catch (error) {
    return { ok: false, message: errorMessage(error) }
  }
}

export const createPlaygroundState = () => {
  const input = signal(DEFAULT_INPUT)
  const config = signal(DEFAULT_CONFIG)
  const schema = computed(() => createSchema(config.value))
  const result = computed(() => {
    const currentSchema = schema.value
    if (!currentSchema.ok) {
      return undefined
    }
    return pr.safeParse(currentSchema.schema, input.value)
  })
  const valid = computed(() => result.value?.success === true)
  const report = computed(() => {
    const currentSchema = schema.value
    if (!currentSchema.ok) {
      return `Config parse error: ${currentSchema.message}`
    }

    const currentResult = result.value
    if (currentResult === undefined || currentResult.success) {
      return ""
    }
    return pr.summarize(currentResult.issues)
  })

  const reset = () => {
    batch(() => {
      input.value = DEFAULT_INPUT
      config.value = DEFAULT_CONFIG
    })
  }

  return { input, config, schema, result, valid, report, reset }
}

export const playground = createPlaygroundState()
