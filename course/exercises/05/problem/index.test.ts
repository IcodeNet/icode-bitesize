import { test } from "vitest";
import assert from "node:assert/strict";
import { createRedactor, isUkPhone, luhnValid } from "./index.ts";

// Every sensitive-looking value is built at run time from harmless parts, so nothing real-looking sits in the repo.
const email = (name: string) => [name, "example.com"].join("@");
const mobile = (last: string) => ["07700", "900" + last].join(" ");
const london = ["020", "7946", "0" + "018"].join(" ");
const international = ["+44", "7700", "900" + "456"].join(" ");
/** Appends the Luhn check digit to a string of digits (worked out here, independently of the code under test). */
const withCheckDigit = (body: string) => {
  const sum = [...body].reverse().reduce((total, ch, i) => {
    const d = Number(ch) * (i % 2 === 0 ? 2 : 1);
    return total + (d > 9 ? d - 9 : d);
  }, 0);
  return body + ((10 - (sum % 10)) % 10);
};
const card = withCheckDigit("4" + "0".repeat(12) + "12");
const spacedCard = card.match(/.{4}/g)!.join(" ");
const notCard = card.slice(0, -1) + ((Number(card.at(-1)) + 1) % 10);
const key = ["sk", "test", "a1b2".repeat(6)].join("_");
const githubToken = "ghp" + "_" + "Ab3".repeat(12);

test("luhnValid accepts numbers with the right check digit and rejects the rest", () => {
  assert.equal(luhnValid(card), true);
  assert.equal(luhnValid(notCard), false);
  assert.equal(luhnValid(withCheckDigit("7992739871")), true);
  assert.equal(luhnValid("12a4"), false);
  assert.equal(luhnValid(""), false);
});

test("isUkPhone needs 0 or +44 followed by ten digits", () => {
  assert.equal(isUkPhone(mobile("123")), true);
  assert.equal(isUkPhone(london), true);
  assert.equal(isUkPhone(international), true);
  assert.equal(isUkPhone("0" + "12345"), false);
  assert.equal(isUkPhone("+44 " + "1234"), false);
});

test("redact replaces each kind with a numbered placeholder", () => {
  const r = createRedactor();
  const text = `Contact ${email("dana")} or ${mobile("123")}. Card ${spacedCard}. Key ${key}.`;
  assert.equal(r.redact(text), "Contact [EMAIL_1] or [PHONE_1]. Card [CARD_1]. Key [KEY_1].");
  assert.deepEqual(r.map(), {
    "[KEY_1]": key,
    "[EMAIL_1]": email("dana"),
    "[CARD_1]": spacedCard,
    "[PHONE_1]": mobile("123"),
  });
});

test("the same value keeps the same placeholder, across calls in a conversation", () => {
  const r = createRedactor();
  assert.equal(r.redact(`${email("dana")} and ${email("lee")}`), "[EMAIL_1] and [EMAIL_2]");
  assert.equal(r.redact(`Reply to ${email("lee")}, copy ${email("dana")}`), "Reply to [EMAIL_2], copy [EMAIL_1]");
});

test("London and international numbers are phones too", () => {
  const r = createRedactor();
  assert.equal(r.redact(`Office ${london}, mobile ${international}`), "Office [PHONE_1], mobile [PHONE_2]");
});

test("a long number that fails the Luhn check is left alone", () => {
  const r = createRedactor();
  assert.equal(r.redact(`Order ${notCard} shipped`), `Order ${notCard} shipped`);
  assert.equal(r.redact(`Card ${card}`), "Card [CARD_1]");
});

test("token formats with known prefixes are keys", () => {
  const r = createRedactor();
  assert.equal(r.redact(`token=${githubToken}`), "token=[KEY_1]");
  const awsStyle = "AKIA" + "QX7Z".repeat(4);
  assert.equal(r.redact(awsStyle), "[KEY_2]");
});

test("ordinary text, short numbers and placeholders are not redacted", () => {
  const r = createRedactor();
  const text = "Meet at 10:30 in room 204, ask for ticket 88213. See [EMAIL_9].";
  assert.equal(r.redact(text), text);
});

test("restore puts the original values back into a model's reply", () => {
  const r = createRedactor();
  const prompt = r.redact(`Write to ${email("dana")} about card ${card}.`);
  assert.equal(prompt, "Write to [EMAIL_1] about card [CARD_1].");
  const reply = "Draft for [EMAIL_1]: the card [CARD_1] is updated. [PHONE_7] is unknown.";
  assert.equal(r.restore(reply), `Draft for ${email("dana")}: the card ${card} is updated. [PHONE_7] is unknown.`);
});
