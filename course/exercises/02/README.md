# Your first eval

About 20 minutes. No account or API key needed: the model in this lab is a scripted fake.

## Concept

When you change a prompt, a model or a retrieval setting, some answers get better and some get worse. Reading a few outputs by eye does not tell you which. An **eval** does: a fixed set of inputs, a rule that decides whether each output is right, and a number you can compare between versions.

```text
golden set ──► model ──► outputs ──► checks ──► pass rate ──► gate
 (input,                                         3/4 = 0.75    ship or stop
  check)
```

**The golden set** is a list of cases you trust: an input, and how to judge its output. Start small, with ten or twenty cases taken from real questions, and add a case every time you find a bug.

**Checks** turn "is this right?" into code. Start with the cheapest that works:

- **exact:** the output, trimmed, equals the expected text. Good for numbers, labels and IDs.
- **contains:** the output includes a phrase, ignoring case. Good for "the answer mentions 30 days".
- **regex:** the output matches a pattern. Good for formats such as dates or JSON keys.

Fuzzier judgements (tone, helpfulness) need a model or a person to grade them, but they build on the same loop.

**The pass rate** is passed cases divided by total cases. On its own it hides trade-offs: a change can fix one case and break another and keep the same number.

**A regression gate** catches that. Compare the new run with a **baseline** (the last version you shipped) and block the change when any case that passed before now fails, or when the pass rate drops below a minimum. Then every release is at least as good as the one before on the cases you care about.

## Check questions

```question
id: eval-same-rate
prompt: A new prompt keeps the pass rate at 0.75, but one case that passed before now fails and another that failed now passes. Should the gate let it ship?
options:
  - Yes, the pass rate did not change
  - No, a case that passed in the baseline now fails, so it is a regression to look at first
  - Only if the new prompt is shorter
answer: No, a case that passed in the baseline now fails, so it is a regression to look at first
explanation: >-
  The pass rate counts cases, not which ones. A regression means something users relied on stopped working. The team
  can still decide the trade is worth it, but that decision belongs to a person, not to an unchanged average.
```

```question
id: eval-which-check
prompt: Which check suits the question "Give the date 1 March 2026 in ISO format"?
options:
  - contains "March"
  - A regex that matches the whole output against 2026-03-01
  - No check, because dates are fuzzy
answer: A regex that matches the whole output against 2026-03-01
explanation: >-
  The format is the point of the question, so the check must test the format. Anchoring the pattern with ^ and $ also
  rejects extra text around the date.
```

```question
id: eval-fake-model
prompt: Why does this lab use a scripted fake model instead of a real one?
answer: >-
  A fake gives the same output every time, needs no key or network, and costs nothing, so the tests test your eval code
  and not the mood of a model.
explanation: >-
  An eval harness is ordinary code and deserves ordinary, deterministic tests. Once it works, you point it at a real
  model and the same checks, pass rate and gate apply.
```

## Hands-on

`scriptedModel` is written for you: it answers from a fixed script. Implement in `index.ts`:

- `runCheck(output, check)`: `exact` compares trimmed text, `contains` ignores case, `regex` builds `new RegExp(pattern, flags)`.
- `runEval(cases, model)` returns each case's `{ id, output, passed }`, the `passed` and `total` counts and `passRate`, rounded to three decimal places. It throws `Golden set is empty` for no cases and `Duplicate case id: <id>` for a repeated id.
- `gate(current, baseline, minPassRate)` returns `{ ok, regressions, reasons }`. A regression is a case that passed in the baseline and fails now; a case that is new to the golden set is never one. Add the reason `Pass rate <rate> is below <min>` when the rate is too low, then `Regressed: <ids>` (comma-separated) when there are regressions.

The tests compare two scripted versions, `v1` and `v2`, with the same pass rate and one regression.

## What next

Copy the harness into a project, swap `scriptedModel` for a real model call, and run it in CI before every prompt change. Add a golden case for each bug you fix. **Next:** Bitesize 3 traces an agent so you can see why a case failed.

## Further reading

- [Langfuse 101, a hands-on guide to tracing and evals](https://github.com/IcodeNet/langfuse-101)
- [Langfuse scores data model](https://langfuse.com/docs/evaluation/scores/data-model)
