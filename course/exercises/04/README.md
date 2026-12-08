# An MCP tool in 50 lines

About 25 minutes. No SDK, account or API key needed: you write the server's message handler yourself and test it in-process.

## Concept

The **Model Context Protocol (MCP)** is an open protocol that lets an AI application, the **client**, use capabilities offered by a **server**. One of those capabilities is **tools**: functions the model can ask to run, such as "search orders" or "convert a temperature".

A tool is described by three things the model reads:

- **name:** a unique identifier, such as `convert_temperature`.
- **description:** plain English that tells the model when and why to use it. The model chooses tools from these words, so write them for a reader who knows nothing else.
- **inputSchema:** a JSON Schema for the arguments: their names, types, allowed values and which are required.

MCP messages are **JSON-RPC 2.0**: each request has `"jsonrpc": "2.0"`, an `id`, a `method` and optional `params`, and each response carries the same `id` with either a `result` or an `error`. A message without an `id` is a **notification**, and gets no response.

```text
client                                   server
  │ {"id":1,"method":"tools/list"}          │
  │ ───────────────────────────────────────►│
  │ {"id":1,"result":{"tools":[…]}}         │
  │ ◄───────────────────────────────────────│
  │ {"id":2,"method":"tools/call",          │
  │  "params":{"name":"convert_temperature",│
  │   "arguments":{"value":21,"from":"C",   │
  │                "to":"F"}}}              │
  │ ───────────────────────────────────────►│  validate, then run
  │ {"id":2,"result":{"content":[{"type":   │
  │  "text","text":"21 C is 69.8 F"}],      │
  │  "isError":false}}                      │
  │ ◄───────────────────────────────────────│
```

**Two kinds of failure.** A problem with the request itself (an unknown method, an unknown tool, a message that is not JSON-RPC) is a JSON-RPC `error` with a standard code. A problem the model can fix by trying again (wrong arguments, a tool that fails) comes back as a normal `result` with `isError: true` and a message in `content`, so the model can read it and correct its call. This split follows MCP specification revision 2025-11-25, which treats input validation errors as tool execution errors. A newer revision, 2026-07-28, exists; check [its changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) before you build against the current protocol.

**Never trust arguments.** The model writes them, and a model can be wrong or be steered by text it has read. Validate every call against the schema before running anything.

A real server on revision 2025-11-25 also answers `initialize` and talks over a transport such as standard input and output. An SDK handles those parts; the tool logic you write here stays the same.

## Check questions

```question
id: mcp-description
prompt: Why does a tool's description matter as much as its code?
options:
  - The description is shown to the user as a help page
  - The model decides when to call the tool, and with what, mostly from its name, description and input schema
  - Descriptions are compiled into the input schema
answer: The model decides when to call the tool, and with what, mostly from its name, description and input schema
explanation: >-
  The model never sees the code. A vague description leads to the tool being skipped or called at the wrong time, and a
  loose schema leads to bad arguments.
```

```question
id: mcp-invalid-args
prompt: The model calls convert_temperature with value set to the text "warm". What does this lab's server return?
options:
  - A JSON-RPC error with code -32601
  - A result with isError set to true and a message saying value must be a number
  - Nothing, because invalid calls are ignored
answer: A result with isError set to true and a message saying value must be a number
explanation: >-
  The request is well formed and names a real tool, so it is not a protocol error. Returning the problem as a tool
  result puts the message in front of the model, which can fix the argument and call again.
```

```question
id: mcp-notification
prompt: A client sends a JSON-RPC message with a method but no id. What should the server send back?
options:
  - A result with id set to null
  - Nothing, because a message without an id is a notification
  - An invalid request error
answer: Nothing, because a message without an id is a notification
explanation: >-
  JSON-RPC 2.0 defines a request without an id as a notification, which the receiver must not reply to. Clients send
  notifications, such as the one that says initialisation is complete, to inform rather than to ask.
```

## Hands-on

`index.ts` defines the message types, the error codes and one tool, `convert_temperature`, with its schema and its `run` function. Implement:

- `validateArguments(schema, args)` returns a list of problems, empty when the arguments are valid. Anything other than a plain object gives `arguments must be an object`. Otherwise list `<key> is required` for each missing required key, then check each given key in order: `<key> is not allowed` when it is not in `properties` and `additionalProperties` is `false`; `<key> must be a <type>` when the type is wrong (a number must also be finite); `<key> must be one of <values>` when it is not in the `enum`.
- `handle(message, tools)` returns the response, or `null` for a notification:
  - not JSON-RPC 2.0, or no method: error `INVALID_REQUEST`, `Invalid request`;
  - `tools/list`: every tool's `name`, `description` and `inputSchema`, never its `run` function;
  - `tools/call` with an unknown tool: error `INVALID_PARAMS`, `Unknown tool: <name>`;
  - `tools/call` with invalid arguments: a result with `isError: true` and the text `Invalid arguments: <problems joined by "; ">`;
  - `tools/call` that runs: a result with the tool's text and `isError: false`; if the tool throws, `isError: true` and `Tool failed: <message>`;
  - any other method: error `METHOD_NOT_FOUND`, `Method not found: <method>`.

The reference solution is about 50 lines for both functions. The tests play the client.

## What next

Add a second tool with a required string argument and an optional boolean, and watch `tools/list` describe it. Then move your tool into a server built with an official MCP SDK and connect it to an MCP client. **Next:** Bitesize 5 keeps personal data and secrets out of what you send to a model.

## Further reading

- [Model Context Protocol documentation](https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro)
- [MCP specification: tools (revision 2025-11-25)](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- [MCP specification changelog (revision 2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
- [Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp)
