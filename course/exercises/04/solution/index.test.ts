import { test } from "vitest";
import assert from "node:assert/strict";
import { INVALID_PARAMS, INVALID_REQUEST, METHOD_NOT_FOUND, TOOLS, handle, validateArguments, type Request, type Tool } from "./index.ts";

// The client side, modelled in-process: each test sends one JSON-RPC message and reads the response.
const call = (name: string, args: unknown, id: number = 2): Request => ({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } });
const schema = TOOLS[0].inputSchema;

test("validateArguments accepts valid arguments", () => {
  assert.deepEqual(validateArguments(schema, { value: 21, from: "C", to: "F" }), []);
});

test("validateArguments reports missing, mistyped, unknown and out-of-range arguments", () => {
  assert.deepEqual(validateArguments(schema, { value: "hot", from: "K", extra: 1 }), [
    "to is required",
    "value must be a number",
    "from must be one of C, F",
    "extra is not allowed",
  ]);
  assert.deepEqual(validateArguments(schema, { value: Number.NaN, from: "C", to: "F" }), ["value must be a number"]);
  assert.deepEqual(validateArguments(schema, [1, 2]), ["arguments must be an object"]);
  assert.deepEqual(validateArguments(schema, null), ["arguments must be an object"]);
});

test("tools/list returns each tool's name, description and input schema, but not its code", () => {
  const response = handle({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.deepEqual(response, {
    jsonrpc: "2.0",
    id: 1,
    result: { tools: [{ name: "convert_temperature", description: TOOLS[0].description, inputSchema: schema }] },
  });
});

test("tools/call runs the tool and returns text content", () => {
  assert.deepEqual(handle(call("convert_temperature", { value: 21, from: "C", to: "F" })), {
    jsonrpc: "2.0",
    id: 2,
    result: { content: [{ type: "text", text: "21 C is 69.8 F" }], isError: false },
  });
  const back = handle(call("convert_temperature", { value: 212, from: "F", to: "C" }, 3));
  assert.deepEqual(back, { jsonrpc: "2.0", id: 3, result: { content: [{ type: "text", text: "212 F is 100 C" }], isError: false } });
});

test("invalid arguments come back as a tool result with isError, so the model can read them and retry", () => {
  assert.deepEqual(handle(call("convert_temperature", { value: "warm", from: "C", to: "F" })), {
    jsonrpc: "2.0",
    id: 2,
    result: { content: [{ type: "text", text: "Invalid arguments: value must be a number" }], isError: true },
  });
});

test("a tool that throws comes back as a tool result with isError", () => {
  const broken: Tool = { name: "broken", description: "Always fails.", inputSchema: { type: "object", properties: {} }, run: () => { throw new Error("disk full"); } };
  assert.deepEqual(handle(call("broken", {}), [broken]), {
    jsonrpc: "2.0",
    id: 2,
    result: { content: [{ type: "text", text: "Tool failed: disk full" }], isError: true },
  });
});

test("an unknown tool is a JSON-RPC invalid params error", () => {
  assert.deepEqual(handle(call("launch_rocket", {})), {
    jsonrpc: "2.0",
    id: 2,
    error: { code: INVALID_PARAMS, message: "Unknown tool: launch_rocket" },
  });
});

test("an unknown method is a method-not-found error, keeping the request id", () => {
  assert.deepEqual(handle({ jsonrpc: "2.0", id: "abc", method: "resources/list" }), {
    jsonrpc: "2.0",
    id: "abc",
    error: { code: METHOD_NOT_FOUND, message: "Method not found: resources/list" },
  });
});

test("a message that is not JSON-RPC 2.0 is an invalid request", () => {
  const bad = { jsonrpc: "1.0", id: 7, method: "tools/list" } as unknown as Request;
  assert.deepEqual(handle(bad), { jsonrpc: "2.0", id: 7, error: { code: INVALID_REQUEST, message: "Invalid request" } });
});

test("a notification, which has no id, gets no response", () => {
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
});
