import { batch, computed, type Signal, signal } from "@preact/signals"
import * as pr from "../../mod.ts"

export const DEFAULT_INPUT = "feat(web): add playground"
export const DEFAULT_OPTIONS = JSON.stringify(
  { verbose: true, color: true },
  null,
  2,
)

const defaultTypes = ["feat", "fix", "docs", "test", "chore"]
const defaultScopes = ["web", "api", "cli"]

export type ConfigState = {
  readonly enabled: Signal<boolean>
  readonly titleOnly: Signal<boolean>
  readonly commitsOnly: Signal<boolean>
  readonly titleAndCommits: Signal<boolean>
  readonly anyCommit: Signal<boolean>
  readonly allowMergeCommits: Signal<boolean>
  readonly allowRevertCommits: Signal<boolean>
}

type SchemaResult =
  | { ok: true; schema: pr.ConfiguredSchema }
  | { ok: false; message: string }

type PlaygroundOptions = pr.ParseOptions & {
  readonly color: boolean
}

type OptionsResult =
  | { ok: true; options: PlaygroundOptions }
  | { ok: false; message: string }

const errorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message
  }
  return String(error)
}

const yamlBoolean = (name: string, value: boolean): string => {
  return `${name}: ${value ? "true" : "false"}`
}

const yamlStringArray = (name: string, values: readonly string[]): string => {
  return `${name}: [${values.map((value) => JSON.stringify(value)).join(", ")}]`
}

const configToYaml = (config: ConfigState): string => {
  return [
    yamlBoolean("enabled", config.enabled.value),
    yamlBoolean("titleOnly", config.titleOnly.value),
    yamlBoolean("commitsOnly", config.commitsOnly.value),
    yamlBoolean("titleAndCommits", config.titleAndCommits.value),
    yamlBoolean("anyCommit", config.anyCommit.value),
    yamlStringArray("types", defaultTypes),
    yamlStringArray("scopes", defaultScopes),
    yamlBoolean("allowMergeCommits", config.allowMergeCommits.value),
    yamlBoolean("allowRevertCommits", config.allowRevertCommits.value),
  ].join("\n")
}

const createConfigState = (): ConfigState => {
  return {
    enabled: signal(true),
    titleOnly: signal(false),
    commitsOnly: signal(false),
    titleAndCommits: signal(false),
    anyCommit: signal(false),
    allowMergeCommits: signal(false),
    allowRevertCommits: signal(false),
  }
}

const resetConfig = (config: ConfigState) => {
  config.enabled.value = true
  config.titleOnly.value = false
  config.commitsOnly.value = false
  config.titleAndCommits.value = false
  config.anyCommit.value = false
  config.allowMergeCommits.value = false
  config.allowRevertCommits.value = false
}

const createSchema = (configText: string): SchemaResult => {
  try {
    return { ok: true, schema: pr.parseConfig(configText) }
  } catch (error) {
    return { ok: false, message: errorMessage(error) }
  }
}

const parseOptions = (input: string): OptionsResult => {
  try {
    const parsed = JSON.parse(input) as unknown
    if (
      typeof parsed !== "object" || parsed === null || Array.isArray(parsed)
    ) {
      return { ok: false, message: "options must be a JSON object" }
    }

    const record = parsed as Record<string, unknown>
    const verbose = record.verbose
    const color = record.color
    if (verbose !== undefined && typeof verbose !== "boolean") {
      return { ok: false, message: "options.verbose must be boolean" }
    }
    if (color !== undefined && typeof color !== "boolean") {
      return { ok: false, message: "options.color must be boolean" }
    }

    return {
      ok: true,
      options: {
        verbose: verbose ?? true,
        color: color ?? true,
      },
    }
  } catch (error) {
    return { ok: false, message: errorMessage(error) }
  }
}

const pathToString = (issue: pr.ParseIssue): string => {
  return issue.path?.map((entry) => {
    if (typeof entry === "object" && entry !== null) {
      return String(entry.key)
    }
    return String(entry)
  }).join(".") ?? ""
}

const issueLine = (issue: pr.ParseIssue): string => {
  const path = pathToString(issue)
  if (path.length === 0) {
    return issue.message
  }
  return `${path}: ${issue.message}`
}

const escapeHtml = (input: string): string => {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

const colorizeReportLine = (line: string): string => {
  const escaped = escapeHtml(line)
  if (line.startsWith("Error:")) {
    return `<span class="report-error">${escaped}</span>`
  }
  if (line.includes("Help ")) {
    return `<span class="report-help">${escaped}</span>`
  }
  if (line.includes("^") || line.includes("`---") || line.includes("`-")) {
    return `<span class="report-mark">${escaped}</span>`
  }
  return escaped
}

const reportHtml = (report: string, color: boolean): string => {
  if (!color) {
    return escapeHtml(report)
  }
  return report.split("\n").map(colorizeReportLine).join("\n")
}

const extractSuggestion = (report: string): string => {
  const match = /Example: ([^\n]+)/.exec(report)
  return match?.[1].trim() ?? ""
}

export const createPlaygroundState = () => {
  const input = signal(DEFAULT_INPUT)
  const config = createConfigState()
  const options = signal(DEFAULT_OPTIONS)
  const configText = computed(() => configToYaml(config))
  const schema = computed(() => createSchema(configText.value))
  const parsedOptions = computed(() => parseOptions(options.value))
  const result = computed(() => {
    const currentSchema = schema.value
    const currentOptions = parsedOptions.value
    if (!currentSchema.ok || !currentOptions.ok) {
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

    const currentOptions = parsedOptions.value
    if (!currentOptions.ok) {
      return `Options parse error: ${currentOptions.message}`
    }

    const currentResult = result.value
    if (currentResult === undefined || currentResult.success) {
      return ""
    }
    if (currentOptions.options.verbose === false) {
      return issueLine(currentResult.issues[0])
    }
    return pr.summarize(currentResult.issues)
  })
  const color = computed(() => {
    const currentOptions = parsedOptions.value
    return currentOptions.ok ? currentOptions.options.color : true
  })
  const html = computed(() => reportHtml(report.value, color.value))
  const suggestion = computed(() => extractSuggestion(report.value))

  const applySuggestion = () => {
    if (suggestion.value.length > 0) {
      input.value = suggestion.value
    }
  }

  const reset = () => {
    batch(() => {
      input.value = DEFAULT_INPUT
      resetConfig(config)
      options.value = DEFAULT_OPTIONS
    })
  }

  return {
    input,
    config,
    configText,
    options,
    schema,
    parsedOptions,
    result,
    valid,
    report,
    reportHtml: html,
    suggestion,
    applySuggestion,
    reset,
  }
}

export const playground = createPlaygroundState()
