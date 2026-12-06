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
  const nodes = new Map<string, TraceNode>();
  for (const observation of observations) {
    if (nodes.has(observation.id)) throw new Error(`Duplicate observation: ${observation.id}`);
    nodes.set(observation.id, { ...observation, children: [] });
  }
  const roots: TraceNode[] = [];
  for (const node of nodes.values()) {
    if (node.parentObservationId === null) roots.push(node);
    else {
      const parent = nodes.get(node.parentObservationId);
      if (!parent) throw new Error(`Unknown parent ${node.parentObservationId} for ${node.id}`);
      parent.children.push(node);
    }
  }
  for (const node of nodes.values()) node.children.sort(byStart);
  return roots.sort(byStart);
}

/** The total cost of the trace's generations, and the time from the first start to the last end. */
export function totals(observations: Observation[]): Totals {
  if (observations.length === 0) return { costUsd: 0, latencyMs: 0 };
  const cost = observations.reduce((sum, o) => sum + (o.type === "GENERATION" ? (o.totalCost ?? 0) : 0), 0);
  const start = Math.min(...observations.map((o) => ms(o.startTime)));
  const end = Math.max(...observations.map((o) => ms(o.endTime ?? o.startTime)));
  return { costUsd: Math.round(cost * 1e6) / 1e6, latencyMs: end - start };
}

/** The span or generation that took longest; the earlier one wins a tie. Undefined when there is none. */
export function slowestSpan(observations: Observation[]): Slowest | undefined {
  let best: Slowest | undefined;
  for (const o of [...observations].sort(byStart)) {
    if (o.type === "EVENT" || o.endTime === null) continue;
    const durationMs = ms(o.endTime) - ms(o.startTime);
    if (!best || durationMs > best.durationMs) best = { id: o.id, name: o.name, durationMs };
  }
  return best;
}

/** Draws the tree as indented text, one observation per line, for reading a trace in a terminal. */
export function render(nodes: TraceNode[], depth = 0): string[] {
  return nodes.flatMap((node) => [`${"  ".repeat(depth)}${node.type.toLowerCase()} ${node.name}`, ...render(node.children, depth + 1)]);
}
