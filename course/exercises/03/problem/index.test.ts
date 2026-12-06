import { test } from "vitest";
import assert from "node:assert/strict";
import { buildTree, render, slowestSpan, totals, type Observation } from "./index.ts";

// One agent run, exported as flat rows in no particular order: an agent span that plans with a model, calls a tool,
// then answers with a model.
const at = (s: number) => new Date(Date.UTC(2026, 0, 15, 9, 0, 0) + s * 1000).toISOString();
const row = (o: Partial<Observation> & Pick<Observation, "id" | "type" | "name">): Observation => ({
  traceId: "trace-1",
  parentObservationId: null,
  startTime: at(0),
  endTime: at(0),
  ...o,
});

const EXPORT: Observation[] = [
  row({ id: "answer", type: "GENERATION", name: "write-answer", parentObservationId: "agent", startTime: at(3.2), endTime: at(5.0), model: "model-b", totalCost: 0.0021 }),
  row({ id: "search", type: "SPAN", name: "tool:search-orders", parentObservationId: "agent", startTime: at(1.5), endTime: at(3.0) }),
  row({ id: "agent", type: "SPAN", name: "support-agent", startTime: at(0), endTime: at(5.1) }),
  row({ id: "plan", type: "GENERATION", name: "plan", parentObservationId: "agent", startTime: at(0.1), endTime: at(1.4), model: "model-a", totalCost: 0.0007 }),
  row({ id: "cache-miss", type: "EVENT", name: "cache-miss", parentObservationId: "search", startTime: at(1.6), endTime: null }),
  row({ id: "db", type: "SPAN", name: "db-query", parentObservationId: "search", startTime: at(1.7), endTime: at(2.9) }),
];

test("buildTree nests observations under their parents, in start-time order", () => {
  const roots = buildTree(EXPORT);
  assert.equal(roots.length, 1);
  assert.equal(roots[0].id, "agent");
  assert.deepEqual(roots[0].children.map((c) => c.id), ["plan", "search", "answer"]);
  assert.deepEqual(roots[0].children[1].children.map((c) => c.id), ["cache-miss", "db"]);
  assert.deepEqual(roots[0].children[0].children, []);
  assert.equal(roots[0].children[2].model, "model-b", "nodes keep their fields");
});

test("render shows the tree the way a trace view does", () => {
  assert.deepEqual(render(buildTree(EXPORT)), [
    "span support-agent",
    "  generation plan",
    "  span tool:search-orders",
    "    event cache-miss",
    "    span db-query",
    "  generation write-answer",
  ]);
});

test("buildTree does not change its input", () => {
  const copy = structuredClone(EXPORT);
  buildTree(EXPORT);
  assert.deepEqual(EXPORT, copy);
});

test("buildTree refuses a duplicate id and a parent that is not in the export", () => {
  assert.throws(() => buildTree([...EXPORT, EXPORT[0]]), /Duplicate observation: answer/);
  const orphan = row({ id: "lost", type: "SPAN", name: "lost", parentObservationId: "nowhere" });
  assert.throws(() => buildTree([...EXPORT, orphan]), /Unknown parent nowhere for lost/);
});

test("totals adds the cost of generations and measures first start to last end", () => {
  assert.deepEqual(totals(EXPORT), { costUsd: 0.0028, latencyMs: 5100 });
});

test("totals ignores cost on anything but a generation, and an empty export is zero", () => {
  const odd = [...EXPORT, row({ id: "x", type: "SPAN", name: "x", startTime: at(1), endTime: at(2), totalCost: 5 })];
  assert.equal(totals(odd).costUsd, 0.0028);
  assert.deepEqual(totals([]), { costUsd: 0, latencyMs: 0 });
});

test("slowestSpan finds the longest span or generation", () => {
  const children = EXPORT.filter((o) => o.id !== "agent");
  assert.deepEqual(slowestSpan(children), { id: "answer", name: "write-answer", durationMs: 1800 });
  assert.deepEqual(slowestSpan(EXPORT), { id: "agent", name: "support-agent", durationMs: 5100 });
});

test("slowestSpan skips events and unfinished observations, and prefers the earlier one in a tie", () => {
  const tie = [
    row({ id: "late", type: "SPAN", name: "late", startTime: at(2), endTime: at(3) }),
    row({ id: "early", type: "SPAN", name: "early", startTime: at(0), endTime: at(1) }),
    row({ id: "open", type: "SPAN", name: "open", startTime: at(0), endTime: null }),
  ];
  assert.deepEqual(slowestSpan(tie), { id: "early", name: "early", durationMs: 1000 });
  assert.equal(slowestSpan([row({ id: "e", type: "EVENT", name: "e" })]), undefined);
});
