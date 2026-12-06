# Write a CLAUDE.md

About 20 minutes. No account or API key needed: everything runs on your machine.

## Concept

A coding agent starts every session knowing nothing about your project. A **project instructions file** is the short note it reads first, so it does not have to guess how to build, test or style your code. Claude Code reads a file named `CLAUDE.md` in the root of the repository (or `.claude/CLAUDE.md`) at the start of each session, and `/init` writes a first draft for you to edit.

A good file is short, specific and true. It answers the questions a new teammate asks on day one:

```text
## Commands      how to install, build and lint
## Testing       how to run the tests, and what a change must include
## Code style    the conventions a linter does not catch
## Don'ts        what must never happen (edit generated files, commit .env)
```

**Keep it short.** Every line is read in every session and competes for attention with the task. A long file buries the rules that matter. Move detail that matters only for part of the code into path-scoped rules in `.claude/rules/`, or link to a doc the agent can open when it needs it. An import such as `@docs/architecture.md` organises a long file, but the imported file still loads in every session, so it does not save context. An import that points at a missing file adds nothing, so check that it resolves.

**Never put secrets in it.** The file is committed and shared, and everything in it goes into the model's context. Say *where* a key lives ("set `PAYMENTS_KEY` in `.env`"), never its value.

**Make rules checkable.** "Write good code" changes nothing. "Run `npm test` before every commit" is a rule an agent can follow and you can verify.

## Check questions

```question
id: claude-md-secret
prompt: A teammate adds a working API key to CLAUDE.md "so the agent can call the staging service". What is the right fix?
options:
  - Keep it, because CLAUDE.md is only read by the agent
  - Remove the value, rotate the key, and write where the key is configured instead
  - Move the key to the bottom of the file
answer: Remove the value, rotate the key, and write where the key is configured instead
explanation: >-
  CLAUDE.md is committed with the code and sent to the model in every session, so a value in it is exposed to everyone
  with the repository and to every prompt. Once exposed, a key must be rotated. The file should only say where the key
  is set, such as an environment variable read from a git-ignored .env file.
```

```question
id: claude-md-length
prompt: Why does a 600-line CLAUDE.md often work worse than a 60-line one?
options:
  - The agent refuses files over 100 lines
  - Every line takes up context in every session, and the rules that matter get lost among the ones that do not
  - Long files cannot contain imports
answer: Every line takes up context in every session, and the rules that matter get lost among the ones that do not
explanation: >-
  The whole file, and every file it imports, is loaded each time. Detail that only matters for one area belongs in a
  path-scoped rule or a linked doc, so the core instructions stay short enough to be followed.
```

```question
id: claude-md-checkable
prompt: Which of these instructions is most useful in a CLAUDE.md?
options:
  - Write clean, high-quality code
  - Run npm test before every commit, and add a test for every bug fix
  - Be careful with the database
answer: Run npm test before every commit, and add a test for every bug fix
explanation: >-
  It names an exact command and a concrete expectation, so the agent knows what to do and you can tell whether it did.
  The other two are true but give the agent nothing specific to act on.
```

## Hands-on

Write a small linter for project instructions, and a generator that writes a starter file that passes it. Implement in `index.ts`:

- `scoreClaudeMd(text, files)` returns `{ score, ok, findings }`:
  - an **error** `Missing section: <name>` for each entry in `REQUIRED_SECTIONS` that no heading mentions (case-insensitive);
  - a **warning** when the draft has more than `MAX_LINES` lines;
  - an **error** `Possible secret on line <n>` for each line that matches one of `SECRET_PATTERNS`;
  - an **error** `Import not found: @<path>` for each `@path` import that is not in `files`. An import starts with `@` at the start of a line or after a space. Ignore `@` inside inline code, inside fenced code blocks, and a trailing full stop after the path;
  - `score` is 100, minus 20 per error and 5 per warning, never below 0. `ok` is true when there are no errors.
- `renderClaudeMd(project)` returns Markdown: `# <name>`, the summary, then `## Commands`, `## Testing`, `## Code style`, `## Don'ts` and, only when there are imports, `## More context` listing each as `- @<path>`. Leave out optional commands that are not given. The tests show the exact lines.

The last test runs your checker on your generator's output: a starter it writes must score 100.

## What next

Run the checker on a real project instructions file of your own and fix what it finds. Then try `/init` in Claude Code on a small repository and compare its draft with the four sections above. **Next:** Bitesize 2 builds your first eval.

## Further reading

- [Manage Claude's memory (CLAUDE.md files and imports)](https://code.claude.com/docs/en/memory)
- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
