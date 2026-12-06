import { test } from "vitest";
import assert from "node:assert/strict";
import { MAX_LINES, renderClaudeMd, scoreClaudeMd, type Project } from "./index.ts";

const GOOD = `# Tidy Tasks

A small task tracker API in TypeScript.

## Commands

- Install: \`npm install\`
- Build: \`npm run build\`

## Testing

- Run all tests: \`npm test\`

## Code style

- Prefer named exports.

## Don'ts

- Never edit files in \`dist/\` by hand.

See @docs/architecture.md for the module layout.
`;

const FILES = ["docs/architecture.md", "package.json"];

test("a complete draft scores 100 with no findings", () => {
  assert.deepEqual(scoreClaudeMd(GOOD, FILES), { score: 100, ok: true, findings: [] });
});

test("each missing required section is an error worth 20 points", () => {
  const draft = "# Notes\n\n## Commands\n\n- `npm test`\n";
  const report = scoreClaudeMd(draft, []);
  assert.deepEqual(
    report.findings.map((f) => f.message),
    ["Missing section: testing", "Missing section: style", "Missing section: don'ts"],
  );
  assert.equal(report.score, 40);
  assert.equal(report.ok, false);
});

test("sections are found by words in any heading, ignoring case", () => {
  const draft = "# X\n## Useful COMMANDS\n## How we test\n## Conventions\n## Things to avoid\n";
  assert.deepEqual(scoreClaudeMd(draft, []).findings, []);
});

test("a draft over the line limit gets a warning worth 5 points", () => {
  const long = GOOD + "- filler\n".repeat(MAX_LINES);
  const report = scoreClaudeMd(long, FILES);
  assert.deepEqual(report.findings.map((f) => [f.rule, f.level]), [["too-long", "warning"]]);
  assert.equal(report.score, 95);
  assert.equal(report.ok, true, "a warning alone does not fail the check");
});

test("a line that looks like a secret is an error, with its line number", () => {
  // Built at run time, so nothing secret-shaped sits in the repository.
  const fakeKey = "API_KEY=" + "z9".repeat(12);
  const report = scoreClaudeMd(GOOD + fakeKey + "\n", FILES);
  const lineNumber = GOOD.split("\n").length;
  assert.deepEqual(report.findings, [{ rule: "secret", level: "error", message: `Possible secret on line ${lineNumber}` }]);
  const prefixed = ["sk", "x".repeat(20)].join("-");
  assert.equal(scoreClaudeMd(GOOD + `Use ${prefixed} locally\n`, FILES).ok, false);
});

test("@path imports must point at files that exist", () => {
  const draft = GOOD + "Also read @docs/missing.md.\n";
  assert.deepEqual(scoreClaudeMd(draft, FILES).findings.map((f) => f.message), ["Import not found: @docs/missing.md"]);
});

test("@ inside code, inside fences and inside email-like text is not an import", () => {
  const draft = GOOD + "Run `npx @scope/tool`.\n\n```sh\nnpm i @types/node\n```\n\nWrite to team@example.com.\n";
  assert.deepEqual(scoreClaudeMd(draft, FILES).findings, []);
});

const PROJECT: Project = {
  name: "Tidy Tasks",
  summary: "A small task tracker API in TypeScript.",
  commands: { install: "npm install", test: "npm test", lint: "npm run lint" },
  style: ["Prefer named exports.", "Keep functions small."],
  donts: ["Never commit .env files."],
  imports: ["docs/architecture.md"],
};

test("renderClaudeMd writes every section in order", () => {
  const text = renderClaudeMd(PROJECT);
  const headings = text.split("\n").filter((line) => line.startsWith("#"));
  assert.deepEqual(headings, ["# Tidy Tasks", "## Commands", "## Testing", "## Code style", "## Don'ts", "## More context"]);
  assert.match(text, /^- Install: `npm install`$/m);
  assert.match(text, /^- Lint: `npm run lint`$/m);
  assert.doesNotMatch(text, /Build:/, "an optional command that is not given is left out");
  assert.match(text, /^- Run all tests: `npm test`$/m);
  assert.match(text, /^- Never commit \.env files\.$/m);
  assert.match(text, /^- @docs\/architecture\.md$/m);
  assert.ok(text.endsWith("\n"));
});

test("renderClaudeMd leaves out More context when there are no imports", () => {
  assert.doesNotMatch(renderClaudeMd({ ...PROJECT, imports: undefined }), /More context/);
});

test("a rendered starter passes the checker", () => {
  assert.deepEqual(scoreClaudeMd(renderClaudeMd(PROJECT), FILES), { score: 100, ok: true, findings: [] });
});
