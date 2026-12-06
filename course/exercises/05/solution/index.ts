/** The kinds of sensitive value the redactor finds, in the order it looks for them. */
export type Kind = "KEY" | "EMAIL" | "CARD" | "PHONE";

/** A redactor keeps one map for a whole conversation, so the same value always gets the same placeholder. */
export interface Redactor {
  redact(text: string): string;
  restore(text: string): string;
  /** Placeholder to original value, for the values seen so far. */
  map(): Record<string, string>;
}

/** Patterns for each kind. Cards and phones are checked further before they are redacted. */
export const PATTERNS: Record<Kind, RegExp> = {
  KEY: /\b(?:sk|pk|rk)[-_][A-Za-z0-9_-]{16,}|\bghp_[A-Za-z0-9]{36}\b|\bAKIA[0-9A-Z]{16}\b/g,
  EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  CARD: /\b(?:\d[ -]?){12,18}\d\b/g,
  PHONE: /(?:\+44\s?|\b0)\d[\d -]{7,11}\d\b/g,
};

/** True when a string of digits passes the Luhn check used by payment card numbers. */
export function luhnValid(digits: string): boolean {
  if (!/^\d{2,}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

/** True when the text has the UK number shape this lab checks: +44 or 0, then 10 more digits. */
export function isUkPhone(text: string): boolean {
  const digits = text.replace(/[^\d]/g, "");
  return text.startsWith("+44") ? /^44\d{10}$/.test(digits) : /^0\d{10}$/.test(digits);
}

const ACCEPT: Record<Kind, (match: string) => boolean> = {
  KEY: () => true,
  EMAIL: () => true,
  CARD: (match) => luhnValid(match.replace(/[ -]/g, "")),
  PHONE: isUkPhone,
};

export function createRedactor(): Redactor {
  const byValue = new Map<string, string>();
  const byPlaceholder = new Map<string, string>();
  const counts: Record<Kind, number> = { KEY: 0, EMAIL: 0, CARD: 0, PHONE: 0 };

  const placeholderFor = (kind: Kind, value: string) => {
    let placeholder = byValue.get(value);
    if (!placeholder) {
      placeholder = `[${kind}_${++counts[kind]}]`;
      byValue.set(value, placeholder);
      byPlaceholder.set(placeholder, value);
    }
    return placeholder;
  };

  return {
    redact(text) {
      let out = text;
      for (const kind of Object.keys(PATTERNS) as Kind[]) {
        out = out.replace(PATTERNS[kind], (match) => (ACCEPT[kind](match) ? placeholderFor(kind, match) : match));
      }
      return out;
    },
    restore(text) {
      return text.replace(/\[(?:KEY|EMAIL|CARD|PHONE)_\d+\]/g, (placeholder) => byPlaceholder.get(placeholder) ?? placeholder);
    },
    map() {
      return Object.fromEntries(byPlaceholder);
    },
  };
}
