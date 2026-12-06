import { test } from "vitest";
import assert from "node:assert/strict";
import { gate, runCheck, runEval, scriptedModel, type GoldenCase } from "./index.ts";

const GOLDEN: GoldenCase[] = [
  { id: "capital", input: "What is the capital of France?", check: { kind: "contains", expected: "Paris" } },
  { id: "sum", input: "What is 2 + 3? Reply with the number only.", check: { kind: "exact", expected: "5" } },
  { id: "date", input: "Give the date 1 March 2026 in ISO format.", check: { kind: "regex", pattern: "^2026-03-01$" } },
  { id: "refund", input: "How many days do customers have to ask for a refund?", check: { kind: "contains", expected: "30 days" } },
];

const v1 = scriptedModel({
  "What is the capital of France?": "The capital of France is Paris.",
  "What is 2 + 3? Reply with the number only.": " 5\n",
  "Give the date 1 March 2026 in ISO format.": "2026-03-01",
});

const v2 = scriptedModel({
  "What is the capital of France?": "PARIS",
  "What is 2 + 3? Reply with the number only.": "The answer is 5",
  "Give the date 1 March 2026 in ISO format.": "2026-03-01",
  "How many days do customers have to ask for a refund?": "Customers have 30 days to ask for a refund.",
});

test("exact compares trimmed text", () => {
  assert.equal(runCheck(" 5\n", { kind: "exact", expected: "5" }), true);
  assert.equal(runCheck("The answer is 5", { kind: "exact", expected: "5" }), false);
});

test("contains ignores case", () => {
  assert.equal(runCheck("PARIS", { kind: "contains", expected: "Paris" }), true);
  assert.equal(runCheck("Lyon", { kind: "contains", expected: "Paris" }), false);
});

test("regex uses the pattern and its flags", () => {
  assert.equal(runCheck("2026-03-01", { kind: "regex", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }), true);
  assert.equal(runCheck("1 March 2026", { kind: "regex", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }), false);
  assert.equal(runCheck("Yes", { kind: "regex", pattern: "^yes$", flags: "i" }), true);
});

test("runEval records each output and the pass rate", () => {
  const report = runEval(GOLDEN, v1);
  assert.deepEqual(report.results, [
    { id: "capital", output: "The capital of France is Paris.", passed: true },
    { id: "sum", output: " 5\n", passed: true },
    { id: "date", output: "2026-03-01", passed: true },
    { id: "refund", output: "I don't know.", passed: false },
  ]);
  assert.equal(report.passed, 3);
  assert.equal(report.total, 4);
  assert.equal(report.passRate, 0.75);
});

test("the pass rate is rounded to three decimal places", () => {
  assert.equal(runEval(GOLDEN.slice(0, 3), scriptedModel({ "What is the capital of France?": "Paris" })).passRate, 0.333);
});

test("runEval refuses an empty golden set and duplicate ids", () => {
  assert.throws(() => runEval([], v1), /Golden set is empty/);
  assert.throws(() => runEval([GOLDEN[0], GOLDEN[0]], v1), /Duplicate case id: capital/);
});

test("the gate passes a change that keeps every passing case and meets the minimum", () => {
  const baseline = runEval(GOLDEN, v1);
  assert.deepEqual(gate(baseline, baseline, 0.75), { ok: true, regressions: [], reasons: [] });
});

test("the gate blocks a regression even when the pass rate stays the same", () => {
  const baseline = runEval(GOLDEN, v1);
  const current = runEval(GOLDEN, v2);
  assert.equal(current.passRate, baseline.passRate, "v2 fixes refund but breaks sum");
  assert.deepEqual(gate(current, baseline, 0.5), { ok: false, regressions: ["sum"], reasons: ["Regressed: sum"] });
});

test("the gate blocks a pass rate below the minimum", () => {
  const baseline = runEval(GOLDEN, v1);
  const result = gate(baseline, baseline, 0.9);
  assert.equal(result.ok, false);
  assert.deepEqual(result.reasons, ["Pass rate 0.75 is below 0.9"]);
});

test("a case new to the golden set is not a regression", () => {
  const baseline = runEval(GOLDEN.slice(0, 3), v1);
  const current = runEval(GOLDEN, v1);
  assert.deepEqual(gate(current, baseline, 0.5).regressions, []);
});
