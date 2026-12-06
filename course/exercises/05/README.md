# Redact before you prompt

About 25 minutes. No account or API key needed, and every sensitive-looking value in the tests is built at run time from harmless parts.

## Concept

A prompt leaves your application. Depending on your set-up it may be sent to a provider, written to logs, kept in a trace, shown in an evaluation dashboard or cached. Anything personal or secret inside it travels to all of those places. The safest personal data in a prompt is the data that is not there.

**What to keep out:**

- **Personal data:** email addresses, phone numbers, names with addresses, account numbers.
- **Payment data:** card numbers. These fall under the PCI DSS card-data security standard, and almost no task needs the real number.
- **Secrets:** API keys, tokens and passwords. A key in a prompt can end up in a log that many people can read, and a model can repeat it in an answer.

**Redact, then restore.** Most tasks need to know *that* there is an email address, not *which* one. Replace each value with a placeholder before the prompt is sent, keep a private map from placeholder to value, and put the values back into the model's reply only where your code needs them:

```text
"Email dana@… about card 4000 …"  ── redact ──►  "Email [EMAIL_1] about card [CARD_1]"  ──► model
                                                 map stays in your process
"Draft for [EMAIL_1] …"  ◄── model    ── restore ──►  "Draft for dana@… …"
```

**Stable placeholders.** The same value gets the same placeholder for the whole conversation. Then the model can still tell that two messages are about the same person, and a reply that mentions `[EMAIL_1]` restores correctly.

**Check, don't just match.** A pattern of 16 digits also matches order numbers. Card numbers end with a **Luhn check digit**: double every second digit from the right (subtracting 9 from any result over 9), add everything up, and a valid number gives a total that ends in 0. Checking it removes most false alarms. Phone numbers get a similar check. Most UK numbers are `0` or `+44` followed by ten more digits, and this lab checks only that shape: a simplification, because some UK numbers have nine digits after the `0`.

**Know the limits.** Patterns catch structured values. They miss a name in free text or an address written out in words. Treat a redactor as one layer, next to collecting less data in the first place.

## Check questions

```question
id: redact-stable
prompt: Why should the same email address get the same placeholder in every message of a conversation?
options:
  - It makes the prompt shorter
  - The model can still tell that two mentions are the same person, and placeholders in its reply restore to the right value
  - Providers reject prompts with repeated placeholders
answer: The model can still tell that two mentions are the same person, and placeholders in its reply restore to the right value
explanation: >-
  If the address became [EMAIL_1] in one message and [EMAIL_3] in the next, the model would treat them as two people,
  and a reply could not be mapped back with confidence.
```

```question
id: redact-luhn
prompt: Why does the redactor run a Luhn check on a 16-digit match before redacting it as a card?
options:
  - Card numbers are always exactly 16 digits
  - The check digit separates real card-shaped numbers from order numbers and other long digit strings, so fewer harmless values are hidden
  - The Luhn check decrypts the card number
answer: The check digit separates real card-shaped numbers from order numbers and other long digit strings, so fewer harmless values are hidden
explanation: >-
  About one in ten random digit strings passes by chance, so the check does not prove a number is a card. It does remove
  most false alarms cheaply, which keeps useful context such as order numbers in the prompt.
```

```question
id: redact-limits
prompt: Name one kind of sensitive data a pattern-based redactor like this one misses, and one way to handle it.
answer: >-
  Free-text personal data, such as a name or an address written in words. Collect less of it in the first place, or add
  a dedicated detector for names and addresses before the prompt is sent.
explanation: >-
  Patterns only find values with a recognisable shape. Redaction is one layer of protection; data minimisation and access
  controls on logs and traces are others.
```

## Hands-on

`index.ts` has the `PATTERNS` for each kind and the `Redactor` interface. Implement:

- `luhnValid(digits)`: true for a string of at least two digits that passes the Luhn check; false for anything else.
- `isUkPhone(text)`: counting digits only, `+44` followed by ten digits, or `0` followed by ten digits.
- `createRedactor()` returns `{ redact, restore, map }`:
  - `redact(text)` applies the patterns in the order `KEY`, `EMAIL`, `CARD`, `PHONE`. It redacts a card match only when its digits pass `luhnValid`, and a phone match only when it passes `isUkPhone`. Each new value gets the next placeholder of its kind (`[EMAIL_1]`, `[EMAIL_2]`, `[CARD_1]`); a value seen before, in any call, gets its existing one;
  - `restore(text)` replaces known placeholders with their values and leaves unknown ones as they are;
  - `map()` returns placeholder to value for everything seen so far.

## What next

Put the redactor between your application and its model client, and redact before you log or trace too. Add a pattern for an identifier your own domain uses, with a test. Review your traces from Bitesize 3: anything sensitive there is a value your redactor should catch.

## Further reading

- [OWASP Top 10 for Large Language Model Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
