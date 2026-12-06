/** One problem found in a CLAUDE.md draft. */
export interface Finding {
  rule: "missing-section" | "too-long" | "secret" | "missing-import";
  level: "error" | "warning";
  message: string;
}

/** The result of checking a draft: a score out of 100 and what lowered it. */
export interface Report {
  score: number;
  ok: boolean;
  findings: Finding[];
}

/** A short description of a project, used to render a starter CLAUDE.md. */
export interface Project {
  name: string;
  summary: string;
  commands: { install: string; build?: string; test: string; lint?: string };
  style: string[];
  donts: string[];
  imports?: string[];
}

/** The sections every CLAUDE.md needs, each found by any heading that contains one of its words. */
export const REQUIRED_SECTIONS: Record<string, string[]> = {
  commands: ["command"],
  testing: ["test"],
  style: ["style", "convention"],
  "don'ts": ["don't", "do not", "never", "avoid"],
};

/** Past this many lines, a project instructions file gets a length warning. */
export const MAX_LINES = 200;

const SECRET_PATTERNS = [
  /\b(?:api[_-]?key|secret|token|password)\b\s*[:=]\s*\S{8,}/i,
  /\bsk-[A-Za-z0-9_-]{16,}/,
];

/** Checks a CLAUDE.md draft. `files` lists the paths that exist in the repository, for `@path` imports. */
export function scoreClaudeMd(text: string, files: string[]): Report {
  // TODO: report each missing required section, a draft over MAX_LINES, secret-like lines and @imports that do not
  // resolve. Score 100, minus 20 per error and 5 per warning, never below 0. ok is true when there are no errors.
  throw new Error("Not implemented: scoreClaudeMd");
}

/** Renders a starter CLAUDE.md for a project, with every required section. */
export function renderClaudeMd(project: Project): string {
  // TODO: title, summary, then Commands, Testing, Code style, Don'ts and (when there are imports) More context.
  throw new Error("Not implemented: renderClaudeMd");
}
