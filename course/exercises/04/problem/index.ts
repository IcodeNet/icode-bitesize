/** The part of JSON Schema this lab supports: an object with typed properties. */
export interface InputSchema {
  type: "object";
  properties: Record<string, { type: "string" | "number" | "boolean"; enum?: unknown[]; description?: string }>;
  required?: string[];
  additionalProperties?: boolean;
}

/** A tool as an MCP server lists it, plus the function that runs it. */
export interface Tool {
  name: string;
  description: string;
  inputSchema: InputSchema;
  run: (args: Record<string, any>) => string;
}

export type Id = string | number;
export interface Request { jsonrpc: "2.0"; id?: Id; method: string; params?: any }
export type Response =
  | { jsonrpc: "2.0"; id: Id | null; result: unknown }
  | { jsonrpc: "2.0"; id: Id | null; error: { code: number; message: string } };

/** JSON-RPC 2.0 error codes. */
export const INVALID_REQUEST = -32600;
export const METHOD_NOT_FOUND = -32601;
export const INVALID_PARAMS = -32602;

/** The one tool this server offers. */
export const TOOLS: Tool[] = [
  {
    name: "convert_temperature",
    description: "Convert a temperature between Celsius (C) and Fahrenheit (F).",
    inputSchema: {
      type: "object",
      properties: {
        value: { type: "number", description: "The temperature to convert" },
        from: { type: "string", enum: ["C", "F"] },
        to: { type: "string", enum: ["C", "F"] },
      },
      required: ["value", "from", "to"],
      additionalProperties: false,
    },
    run: ({ value, from, to }) => {
      const result = from === to ? value : from === "C" ? (value * 9) / 5 + 32 : ((value - 32) * 5) / 9;
      return `${value} ${from} is ${Math.round(result * 10) / 10} ${to}`;
    },
  },
];

/** Every way `args` breaks `schema`, as messages; empty when the arguments are valid. */
export function validateArguments(schema: InputSchema, args: unknown): string[] {
  // TODO: not an object → ["arguments must be an object"]. Otherwise: "<key> is required" for each missing required key,
  // then, for each given key in order, "<key> is not allowed", "<key> must be a <type>" or "<key> must be one of <enum>".
  throw new Error("Not implemented: validateArguments");
}

/** Handles one JSON-RPC message: tools/list and tools/call. A notification (no id) gets no response. */
export function handle(message: Request, tools: Tool[] = TOOLS): Response | null {
  // TODO: invalid request, notifications, tools/list, tools/call (unknown tool, invalid arguments, success, tool error)
  // and unknown methods. The tests show every response.
  throw new Error("Not implemented: handle");
}
