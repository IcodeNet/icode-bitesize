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
  // TODO: only digits (at least two). From the right, double every second digit (subtract 9 when over 9); the sum
  // must end in 0.
  throw new Error("Not implemented: luhnValid");
}

/** True when the text has the UK number shape this lab checks: +44 or 0, then 10 more digits. */
export function isUkPhone(text: string): boolean {
  // TODO: count the digits only; spaces and dashes are allowed.
  throw new Error("Not implemented: isUkPhone");
}

export function createRedactor(): Redactor {
  // TODO: keep a map both ways. redact applies PATTERNS in order (KEY, EMAIL, CARD, PHONE), keeps only cards that pass
  // luhnValid and phones that pass isUkPhone, and gives each new value the next [KIND_n]. restore swaps known
  // placeholders back and leaves unknown ones.
  throw new Error("Not implemented: createRedactor");
}
