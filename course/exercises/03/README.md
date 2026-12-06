# Trace an agent in Langfuse

About 25 minutes. No Langfuse account needed: you work on rows shaped like a trace export.

## Concept

An agent that answers one question may call a model to plan, call a tool, query a database and call a model again. When the answer is wrong or slow, you need to see each of those steps, in order, with its timing and cost. That record is a **trace**.

Langfuse, an open-source observability platform for LLM applications, uses these names:

- **Trace:** one run of your application, such as one request to the agent. Everything below belongs to a trace.
- **Observation:** one step inside a trace. Observations nest: each one can have a parent, so a trace is a tree. There are three kinds you meet first.
  - **Span:** a unit of work with a start and an end, such as a tool call or a database query.
  - **Generation:** a span that is a model call. It also records the model, the token usage and the cost.
  - **Event:** a single moment with no duration, such as "cache miss".
- **Score:** a judgement attached to a trace, an observation, a session or a dataset run: a number, a category, true/false or text. It comes from a user's thumbs-up, a person reviewing, or an automated eval like the one in Bitesize 2.

```text
trace  "support question"
└─ span        support-agent            0.0s ─────────────── 5.1s
   ├─ generation  plan        model-a   0.1s ── 1.4s     $0.0007
   ├─ span        tool:search-orders    1.5s ──── 3.0s
   │  ├─ event    cache-miss            1.6s
   │  └─ span     db-query              1.7s ─── 2.9s
   └─ generation  write-answer model-b  3.2s ──── 5.0s   $0.0021
score  helpfulness = 0.8
```

**Exports are flat.** An API or file export gives you one row per observation, in no useful order, each pointing at its parent with a parent observation id (`parentObservationId` in this lab). To read it the way the trace view shows it, rebuild the tree.

**Latency is wall-clock time.** The trace's latency is from the first start to the last end, not the sum of the steps: child steps run inside their parent, and some run in parallel.

**Cost lives on generations.** Spans and events cost nothing by themselves; the model calls do.

## Check questions

```question
id: trace-generation
prompt: In Langfuse terms, what is the difference between a span and a generation?
options:
  - A generation is a span that represents a model call, and also records the model, token usage and cost
  - A span is always the root of a trace, and generations are its children
  - There is no difference; the names are interchangeable
answer: A generation is a span that represents a model call, and also records the model, token usage and cost
explanation: >-
  Both have a start and an end and can nest. A generation adds what matters for model calls, which is why cost totals
  come from generations.
```

```question
id: trace-latency
prompt: A parent span runs from 0.0s to 5.1s, and its three children take 1.3s, 1.5s and 1.8s. What is the trace's latency?
options:
  - 4.6s, the sum of the children
  - 9.7s, the parent plus the children
  - 5.1s, from the first start to the last end
answer: 5.1s, from the first start to the last end
explanation: >-
  The children run inside the parent's time, so adding them counts the same seconds twice. Latency is the wall-clock
  time a user waits.
```

```question
id: trace-score
prompt: Name one thing a score can attach to in Langfuse, and one thing that can produce a score.
answer: >-
  A trace, an observation, a session or a dataset run. A score can come from user feedback, from a person reviewing
  the trace, or from an automated evaluation.
explanation: >-
  Scores turn traces into something you can measure and filter, for example every trace with low helpfulness, so you
  can open the slow or wrong ones and see which step went astray.
```

## Hands-on

`index.ts` holds the `Observation` row type, a simplified version of an export row, and `render`, which draws a tree as indented text. Implement:

- `buildTree(observations)` returns the root nodes. Each node is a copy of its row with a `children` array. Sort roots and children by start time, then by id (`byStart` does this). Do not change the input. Throw `Duplicate observation: <id>` for a repeated id and `Unknown parent <parent> for <id>` for a parent that is not in the export.
- `totals(observations)` returns `{ costUsd, latencyMs }`: the sum of `totalCost` on generations only, rounded to six decimal places, and the time from the earliest start to the latest end (an observation with no end counts as ending when it starts). An empty export is all zeros.
- `slowestSpan(observations)` returns `{ id, name, durationMs }` for the span or generation with the longest duration, skipping events and observations without an end. In a tie the one that starts first wins. With nothing to measure, it returns `undefined`.

## What next

Instrument a small agent of your own with the Langfuse SDK, open a trace in the UI, and compare its tree with the one you built here. Then add a score from your Bitesize 2 eval to each trace, so failing cases are one filter away. **Next:** Bitesize 4 writes an MCP tool, the kind of step that shows up as a span in a trace.

## Further reading

- [Langfuse observability data model](https://langfuse.com/docs/observability/data-model)
- [Langfuse scores data model](https://langfuse.com/docs/evaluation/scores/data-model)
- [Langfuse 101, a hands-on guide to tracing and evals](https://github.com/IcodeNet/langfuse-101)
