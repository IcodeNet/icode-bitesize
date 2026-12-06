# iCode Bitesize: free 15-minute AI engineering labs

Five short, free, hands-on labs for engineers who build with AI. Each one takes 15 to 30 minutes, stands on its own, and runs in [Icode Workshop](https://github.com/IcodeNet/Icode-workshop): a short lesson, two or three explained check questions, then a failing starter that you make pass its tests. Everything runs offline on your machine: no account, API key or paid service.

| Lab | What you learn | What you build |
|---|---|---|
| [Bitesize 1 · Write a CLAUDE.md](course/exercises/01/README.md) | What belongs in a project instructions file | A checker that scores a CLAUDE.md draft, and a generator for a starter one |
| [Bitesize 2 · Your first eval](course/exercises/02/README.md) | Golden sets, checks, pass rates and regression gates | An eval harness and a gate, run against a scripted fake model |
| [Bitesize 3 · Trace an agent in Langfuse](course/exercises/03/README.md) | Traces, spans, generations and scores | A trace tree from flat export rows, with cost, latency and the slowest span |
| [Bitesize 4 · An MCP tool in 50 lines](course/exercises/04/README.md) | What an MCP tool is: name, description and input schema | A JSON-RPC handler for `tools/list` and `tools/call` with argument validation |
| [Bitesize 5 · Redact before you prompt](course/exercises/05/README.md) | Why personal data and secrets stay out of prompts | A redactor with stable placeholders, Luhn-checked cards and a restore map |

Take them in any order. Each lab ends with "What next" and a short Further reading list.

The repository holds:

| Path | What it is |
|---|---|
| [`course/`](course/) | The course: `course.json`, the five labs in `exercises/`, and the runner scripts in `icode/` with the engine pinned in `icode/engine.json` |
| [`docs/authoring.md`](docs/authoring.md) | How a lab is built |
| [`docs/learner-review-rubric.md`](docs/learner-review-rubric.md) | The review the course passes before it is listed |
| [`AGENTS.md`](AGENTS.md) | Rules for AI agents working on the course |
| [`.github/workflows/`](.github/workflows/) | CI (`verify` and `course`) and link health |
| [`scripts/`](scripts/) | The link checker, its tests, allowlist and expected titles |
| [`.devcontainer/`](.devcontainer/) | A GitHub Codespaces set-up that installs and starts the workshop |

## Learner quick start

Runs on your own machine, or in a GitHub codespace.

**Prerequisites:** Node.js 22.13 or later, with npm, and Git.

```sh
cd course
npm run setup   # installs the pinned Icode engine and the course dependencies
npm start       # opens the workshop at http://127.0.0.1:5173
```

Pick a lab, edit **Your code**, then **Run tests**. Your work and progress are saved in `course/.workshop/` (git-ignored); **Reset your code to the starter** restores the starter and keeps a backup.

To update, run `git pull && npm start` in `course/`. Every course command except `npm run setup` checks the engine checkout in `course/.icode/engine` against the pin in `course/icode/engine.json`, and moves it there first when they differ. Local changes in the engine checkout are never discarded. `ICODE_SKIP_ENGINE_CHECK=1` runs the engine as it is, with a warning, and `ICODE_ENGINE_DIR=/path/to/Icode-workshop` uses a local engine checkout instead.

### Run it in the cloud (GitHub Codespaces)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/IcodeNet/icode-bitesize)

The dev container comes with Node.js 22 and Git. When the codespace is created it runs `cd course && npm run setup`; each time a client attaches, the workshop starts in a terminal of its own and opens in a browser tab (port 5173, labelled **Workshop**). If it doesn't start, run `cd course && npm start`. Keep the forwarded ports private, the default. If a lesson app or diagram stays blank, open the **Workshop sandbox** port (4318) once from the **Ports** panel, then reload the workshop.

A codespace runs under your own GitHub account and uses its monthly allowance ([how Codespaces use is measured](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)). Stop it when you take a break and delete it when you finish, after pushing your work: your progress in `course/.workshop/` lives in the codespace, not in git.

## Course commands

From `course/`:

| Command | What it does |
|---|---|
| `npm run setup` | Clones the pinned engine into `.icode/engine`, installs it and the course dependencies |
| `npm run doctor` | Checks Node.js, npm and the course dependencies |
| `npm start` | Starts the workshop UI (5173) and its API (4317) |
| `npm run typecheck` | Typechecks every starter and solution |
| `npm run validate` | Checks the course structure, manifests and check questions |
| `npm run certificate -- --name "Your name"` | Issues your certificate of completion once every hands-on step passes (also on the Finish page); `npm run certificate -- --verify <file>` checks one. It is a signed record on your machine: it shows the record is unchanged since it was signed by the key it names (compare its verification code with the one on the printed certificate), not who did the work. A hands-on step counts once its tests pass on Your code in the workbench; runs on the Starter or Solution tab do not count, and recaps have no tests |
| `npm test` | Engine acceptance: every starter fails, every solution passes, and the learner journey works |
| `npm run test:browser` | Drives the real workshop UI in Chromium (`npx playwright install chromium` first) |
| `npm run test:tools` | Unit tests for the runner scripts in `icode/` |

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request:

- **verify:** the repository scripts' unit tests (`node --test scripts/*.test.mjs`) and a JSON check of `course.json` and every `lab.json`;
- **course:** setup, doctor, typecheck, the runner scripts' unit tests, validate, engine acceptance and browser acceptance, with the evidence uploaded as the `course-acceptance` artefact.

`.github/workflows/links.yml` checks external links: on pull requests, the links in changed Markdown files (blocking); nightly, every link, with a PR for moved pages and an issue for dead ones. Microsoft Learn links are checked through the public Learn MCP server. Nothing merges automatically.

## Reporting a problem

In the workshop, the flag in each step header (**Report a problem with this step**) opens a new issue in the course repository with the step, track and versions filled in. You can also open one from [Issues](https://github.com/IcodeNet/icode-bitesize/issues/new/choose). Never include keys, tokens or connection strings.

## Make your own course

iCode Bitesize is built from the iCode Academy course template. To start a course of your own from the same template:

```sh
gh repo create IcodeNet/icode-course-<slug> --template IcodeNet/icode-course-template --public --clone
```

[`docs/authoring.md`](docs/authoring.md) explains how modules, steps and check questions fit together.

## Licence

[MIT](LICENSE), copyright iCode.net Limited.
