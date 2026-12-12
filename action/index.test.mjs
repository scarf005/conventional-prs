import test from "node:test"
import assert from "node:assert/strict"

import {
  buildFailureComment,
  evaluatePullRequestValidation,
  inferConfigFormat,
  parseBooleanInput,
  readActionInput,
  readPullRequest,
} from "./src/index.js"

test("inferConfigFormat resolves supported extensions", () => {
  assert.equal(inferConfigFormat(".github/semantic.yml"), "yml")
  assert.equal(inferConfigFormat(".github/semantic.yaml"), "yaml")
  assert.equal(inferConfigFormat(".github/semantic.json"), "json")
  assert.equal(inferConfigFormat(".github/semantic.jsonc"), "jsonc")
  assert.equal(inferConfigFormat(".github/semantic.toml"), "toml")
})

test("parseBooleanInput handles common GitHub input values", () => {
  assert.equal(parseBooleanInput("true"), true)
  assert.equal(parseBooleanInput("YES"), true)
  assert.equal(parseBooleanInput("0", true), false)
  assert.equal(parseBooleanInput(undefined, true), true)
})

test("readPullRequest extracts title and number", () => {
  assert.deepEqual(
    readPullRequest({
      pull_request: {
        number: 7,
        title: "feat: add validation",
      },
    }),
    {
      number: 7,
      title: "feat: add validation",
      mergeMethod: null,
    },
  )
})

test("readPullRequest extracts the auto-merge method", () => {
  assert.equal(
    readPullRequest({
      pull_request: {
        number: 7,
        title: "feat: add validation",
        auto_merge: { merge_method: "rebase" },
      },
    }).mergeMethod,
    "rebase",
  )
})

test("buildFailureComment includes marker, report, and target URL", () => {
  const comment = buildFailureComment({
    report: "Error: invalid title",
    targetUrl: "https://example.com/details",
  })

  assert.match(comment, /conventional-prs-validation/)
  assert.match(comment, /Error: invalid title/)
  assert.match(comment, /https:\/\/example\.com\/details/)
})

const validation = (validTitles, validCommits = new Set()) => ({
  validateTitle: async (title) => ({
    valid: validTitles.has(title),
    report: `title:${title}`,
  }),
  validateCommit: async (message) => ({
    valid: validCommits.has(message),
    report: `commit:${message}`,
  }),
})

test("evaluatePullRequestValidation honors default title-or-any-commit mode", async () => {
  const result = await evaluatePullRequestValidation({
    title: "bad title",
    commits: ["bad commit", "feat: good commit"],
    config: {},
    ...validation(new Set(), new Set(["feat: good commit"])),
  })

  assert.equal(result.valid, true)
})

test("evaluatePullRequestValidation honors commitsOnly with anyCommit false", async () => {
  const result = await evaluatePullRequestValidation({
    title: "feat: good title",
    commits: ["feat: good commit", "bad commit"],
    config: { commitsOnly: true },
    ...validation(
      new Set(["feat: good title"]),
      new Set(["feat: good commit"]),
    ),
  })

  assert.equal(result.valid, false)
  assert.match(result.report, /commit:bad commit/)
})

test("evaluatePullRequestValidation honors commitsOnly with anyCommit true", async () => {
  const result = await evaluatePullRequestValidation({
    title: "bad title",
    commits: ["bad commit", "feat: good commit"],
    config: { commitsOnly: true, anyCommit: true },
    ...validation(new Set(), new Set(["feat: good commit"])),
  })

  assert.equal(result.valid, true)
})

test("evaluatePullRequestValidation honors titleAndCommits", async () => {
  const result = await evaluatePullRequestValidation({
    title: "bad title",
    commits: ["feat: good commit"],
    config: { titleAndCommits: true },
    ...validation(new Set(), new Set(["feat: good commit"])),
  })

  assert.equal(result.valid, false)
  assert.match(result.report, /title:bad title/)
})

for (const mergeMethod of ["merge", "rebase"]) {
  test(`evaluatePullRequestValidation checks every commit on ${mergeMethod} auto-merge`, async () => {
    const result = await evaluatePullRequestValidation({
      title: "feat: good title",
      commits: ["feat: good commit", "sproot"],
      config: {},
      mergeMethod,
      ...validation(
        new Set(["feat: good title"]),
        new Set(["feat: good commit"]),
      ),
    })

    assert.equal(result.valid, false)
    assert.match(result.report, /commit:sproot/)
  })
}

test("evaluatePullRequestValidation checks every commit despite anyCommit on rebase auto-merge", async () => {
  const result = await evaluatePullRequestValidation({
    title: "feat: good title",
    commits: ["feat: good commit", "sproot"],
    config: { commitsOnly: true, anyCommit: true },
    mergeMethod: "rebase",
    ...validation(new Set(), new Set(["feat: good commit"])),
  })

  assert.equal(result.valid, false)
  assert.match(result.report, /commit:sproot/)
})

test("evaluatePullRequestValidation checks every commit with titleOnly on checkAutoMerge rebase", async () => {
  const result = await evaluatePullRequestValidation({
    title: "feat: good title",
    commits: ["feat: good commit", "sproot"],
    config: { titleOnly: true, checkAutoMerge: ["rebase"] },
    mergeMethod: "rebase",
    ...validation(
      new Set(["feat: good title"]),
      new Set(["feat: good commit"]),
    ),
  })

  assert.equal(result.valid, false)
  assert.match(result.report, /commit:sproot/)
})

for (
  const [mergeMethod, config] of [
    ["squash", {}],
    ["rebase", { checkAutoMerge: [] }],
    ["merge", { titleOnly: true, checkAutoMerge: ["rebase"] }],
  ]
) {
  test(`evaluatePullRequestValidation skips commits on ${mergeMethod} auto-merge with ${JSON.stringify(config)}`, async () => {
    const result = await evaluatePullRequestValidation({
      title: "feat: good title",
      commits: ["sproot"],
      config,
      mergeMethod,
      ...validation(new Set(["feat: good title"])),
    })

    assert.equal(result.valid, true)
  })
}

test("readActionInput handles hyphenated GitHub input names", () => {
  assert.equal(
    readActionInput("github-token", { "INPUT_GITHUB-TOKEN": "bot-token" }),
    "bot-token",
  )
})
