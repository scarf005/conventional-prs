import "./app.css"
import { type Signal } from "@preact/signals"
import { playground } from "./playground.ts"

const updateInput = (event: InputEvent) => {
  playground.input.value = (event.currentTarget as HTMLTextAreaElement).value
}

const updateOptions = (event: InputEvent) => {
  playground.options.value = (event.currentTarget as HTMLTextAreaElement).value
}

const setChecked = (target: Signal<boolean>) => (event: InputEvent) => {
  target.value = (event.currentTarget as HTMLInputElement).checked
}

const githubUrl = "https://github.com/scarf005/conventional-prs"

export function App() {
  return (
    <main class="playground">
      <nav class="navbar">
        <h1>Conventional PR Playground</h1>
        <a class="github-link" href={githubUrl} aria-label="GitHub repository">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
        </a>
      </nav>

      <textarea
        aria-label="Title"
        placeholder="Title"
        rows={3}
        value={playground.input.value}
        onInput={updateInput}
        spellcheck={false}
      />

      <fieldset class="config-panel" aria-label="Config">
        <label>
          <input
            type="checkbox"
            checked={playground.config.enabled.value}
            onInput={setChecked(playground.config.enabled)}
          />
          enabled
        </label>
        <label>
          <input
            type="checkbox"
            checked={playground.config.titleOnly.value}
            onInput={setChecked(playground.config.titleOnly)}
          />
          titleOnly
        </label>
        <label>
          <input
            type="checkbox"
            checked={playground.config.commitsOnly.value}
            onInput={setChecked(playground.config.commitsOnly)}
          />
          commitsOnly
        </label>
        <label>
          <input
            type="checkbox"
            checked={playground.config.titleAndCommits.value}
            onInput={setChecked(playground.config.titleAndCommits)}
          />
          titleAndCommits
        </label>
        <label>
          <input
            type="checkbox"
            checked={playground.config.anyCommit.value}
            onInput={setChecked(playground.config.anyCommit)}
          />
          anyCommit
        </label>
        <label>
          <input
            type="checkbox"
            checked={playground.config.allowMergeCommits.value}
            onInput={setChecked(playground.config.allowMergeCommits)}
          />
          allowMergeCommits
        </label>
        <label>
          <input
            type="checkbox"
            checked={playground.config.allowRevertCommits.value}
            onInput={setChecked(playground.config.allowRevertCommits)}
          />
          allowRevertCommits
        </label>
      </fieldset>

      <textarea
        aria-label="Options"
        placeholder="Options"
        rows={4}
        value={playground.options.value}
        onInput={updateOptions}
        spellcheck={false}
      />

      <section class="result-panel">
        <span
          class={playground.valid.value ? "status valid" : "status invalid"}
          aria-label={playground.valid.value ? "Valid" : "Invalid"}
          role="status"
        />
        <button type="button" onClick={playground.reset} aria-label="Reset">
          ↺
        </button>
        {playground.suggestion.value.length > 0 && (
          <button
            type="button"
            class="suggest-button"
            onClick={playground.applySuggestion}
          >
            {playground.suggestion}
          </button>
        )}
        <pre
          dangerouslySetInnerHTML={{ __html: playground.reportHtml.value }}
        />
      </section>
    </main>
  )
}
