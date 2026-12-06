/** How one golden case decides whether an output is right. */
export type Check =
  | { kind: "exact"; expected: string }
  | { kind: "contains"; expected: string }
  | { kind: "regex"; pattern: string; flags?: string };

/** One entry in the golden set: an input and the check its output must pass. */
export interface GoldenCase {
  id: string;
  input: string;
  check: Check;
}

/** Anything that turns an input into an output: here a scripted fake, in production a real model call. */
export type Model = (input: string) => string;

export interface CaseResult {
  id: string;
  output: string;
  passed: boolean;
}

export interface EvalReport {
  results: CaseResult[];
  passed: number;
  total: number;
  passRate: number;
}

export interface GateResult {
  ok: boolean;
  regressions: string[];
  reasons: string[];
}

/** A fake model that answers from a script, so every run gives the same outputs. */
export function scriptedModel(script: Record<string, string>, fallback = "I don't know."): Model {
  return (input) => script[input] ?? fallback;
}

/** True when `output` passes `check`. */
export function runCheck(output: string, check: Check): boolean {
  switch (check.kind) {
    case "exact":
      return output.trim() === check.expected.trim();
    case "contains":
      return output.toLowerCase().includes(check.expected.toLowerCase());
    case "regex":
      return new RegExp(check.pattern, check.flags).test(output);
  }
}

/** Runs every golden case through the model and counts the passes. */
export function runEval(cases: GoldenCase[], model: Model): EvalReport {
  if (cases.length === 0) throw new Error("Golden set is empty");
  const seen = new Set<string>();
  const results = cases.map(({ id, input, check }) => {
    if (seen.has(id)) throw new Error(`Duplicate case id: ${id}`);
    seen.add(id);
    const output = model(input);
    return { id, output, passed: runCheck(output, check) };
  });
  const passed = results.filter((r) => r.passed).length;
  return { results, passed, total: results.length, passRate: Math.round((passed / results.length) * 1000) / 1000 };
}

/** Decides whether a change may ship: a minimum pass rate, and no case that passed in the baseline may fail now. */
export function gate(current: EvalReport, baseline: EvalReport, minPassRate: number): GateResult {
  const before = new Map(baseline.results.map((r) => [r.id, r.passed]));
  const regressions = current.results.filter((r) => before.get(r.id) === true && !r.passed).map((r) => r.id);
  const reasons: string[] = [];
  if (current.passRate < minPassRate) reasons.push(`Pass rate ${current.passRate} is below ${minPassRate}`);
  if (regressions.length) reasons.push(`Regressed: ${regressions.join(", ")}`);
  return { ok: reasons.length === 0, regressions, reasons };
}
