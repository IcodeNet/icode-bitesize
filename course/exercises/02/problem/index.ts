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
  // TODO: exact compares trimmed text; contains ignores case; regex tests new RegExp(pattern, flags).
  throw new Error("Not implemented: runCheck");
}

/** Runs every golden case through the model and counts the passes. */
export function runEval(cases: GoldenCase[], model: Model): EvalReport {
  // TODO: refuse an empty set and duplicate ids; record each output; passRate is passed / total, rounded to 3 places.
  throw new Error("Not implemented: runEval");
}

/** Decides whether a change may ship: a minimum pass rate, and no case that passed in the baseline may fail now. */
export function gate(current: EvalReport, baseline: EvalReport, minPassRate: number): GateResult {
  // TODO: list the regressions (passed in the baseline, fail now) and a reason for each rule that is broken.
  throw new Error("Not implemented: gate");
}
