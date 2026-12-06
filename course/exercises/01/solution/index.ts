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
  const findings: Finding[] = [];
  const lines = text.split(/\r?\n/);
  const headings = lines.filter((line) => /^#{1,6}\s/.test(line)).map((line) => line.toLowerCase());

  for (const [section, words] of Object.entries(REQUIRED_SECTIONS)) {
    if (!headings.some((heading) => words.some((word) => heading.includes(word)))) {
      findings.push({ rule: "missing-section", level: "error", message: `Missing section: ${section}` });
    }
  }

  if (lines.length > MAX_LINES) {
    findings.push({ rule: "too-long", level: "warning", message: `${lines.length} lines; keep it under ${MAX_LINES}` });
  }

  let inFence = false;
  lines.forEach((line, index) => {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (SECRET_PATTERNS.some((pattern) => pattern.test(line))) {
      findings.push({ rule: "secret", level: "error", message: `Possible secret on line ${index + 1}` });
    }
    if (inFence) return;
    const prose = line.replace(/`[^`]*`/g, "");
    for (const match of prose.matchAll(/(?:^|\s)@([\w./-]+)/g)) {
      const path = match[1].replace(/\.$/, "");
      if (!files.includes(path)) {
        findings.push({ rule: "missing-import", level: "error", message: `Import not found: @${path}` });
      }
    }
  });

  const errors = findings.filter((f) => f.level === "error").length;
  const warnings = findings.length - errors;
  return { score: Math.max(0, 100 - 20 * errors - 5 * warnings), ok: errors === 0, findings };
}

/** Renders a starter CLAUDE.md for a project, with every required section. */
export function renderClaudeMd(project: Project): string {
  const { install, build, test, lint } = project.commands;
  const bullets = (items: string[]) => items.map((item) => `- ${item}`);
  const out = [
    `# ${project.name}`,
    "",
    project.summary,
    "",
    "## Commands",
    "",
    `- Install: \`${install}\``,
    ...(build ? [`- Build: \`${build}\``] : []),
    ...(lint ? [`- Lint: \`${lint}\``] : []),
    "",
    "## Testing",
    "",
    `- Run all tests: \`${test}\``,
    "- Add or update a test with every change.",
    "",
    "## Code style",
    "",
    ...bullets(project.style),
    "",
    "## Don'ts",
    "",
    ...bullets(project.donts),
  ];
  if (project.imports?.length) out.push("", "## More context", "", ...bullets(project.imports.map((path) => `@${path}`)));
  return out.join("\n") + "\n";
}
