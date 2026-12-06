/** The kinds of observation in a trace, as Langfuse names them. */
export type ObservationType = "SPAN" | "GENERATION" | "EVENT";

/** One observation from a trace export: a flat row that points at its parent. Real exports carry more fields. */
export interface Observation {
  id: string;
  traceId: string;
  parentObservationId: string | null;
  type: ObservationType;
  name: string;
  startTime: string;
  endTime: string | null;
  model?: string;
  totalCost?: number;
}

/** An observation with its children, in start-time order. */
export interface TraceNode extends Observation {
  children: TraceNode[];
}

export interface Totals {
  costUsd: number;
  latencyMs: number;
}

export interface Slowest {
  id: string;
  name: string;
  durationMs: number;
}

const ms = (time: string) => Date.parse(time);
const byStart = (a: Observation, b: Observation) => ms(a.startTime) - ms(b.startTime) || a.id.localeCompare(b.id);

/** Turns the flat rows of one trace into a tree: the root observations, each with its children. */
export function buildTree(observations: Observation[]): TraceNode[] {
  // TODO: copy each row into a node with children: []; attach it to its parent (or the roots when the parent is null);
  // sort roots and children with byStart. Throw on a duplicate id or an unknown parent.
  throw new Error("Not implemented: buildTree");
}

/** The total cost of the trace's generations, and the time from the first start to the last end. */
export function totals(observations: Observation[]): Totals {
  // TODO: add totalCost of GENERATION rows only, rounded to 6 decimal places; latency is last end minus first start.
  throw new Error("Not implemented: totals");
}

/** The span or generation that took longest; the earlier one wins a tie. Undefined when there is none. */
export function slowestSpan(observations: Observation[]): Slowest | undefined {
  // TODO: skip EVENT rows and rows without an endTime.
  throw new Error("Not implemented: slowestSpan");
}

/** Draws the tree as indented text, one observation per line, for reading a trace in a terminal. */
export function render(nodes: TraceNode[], depth = 0): string[] {
  return nodes.flatMap((node) => [`${"  ".repeat(depth)}${node.type.toLowerCase()} ${node.name}`, ...render(node.children, depth + 1)]);
}
