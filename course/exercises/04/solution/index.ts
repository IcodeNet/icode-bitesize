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
  if (typeof args !== "object" || args === null || Array.isArray(args)) return ["arguments must be an object"];
  const values = args as Record<string, unknown>;
  const problems = (schema.required ?? []).filter((key) => !(key in values)).map((key) => `${key} is required`);
  for (const [key, value] of Object.entries(values)) {
    const rule = schema.properties[key];
    if (!rule) {
      if (schema.additionalProperties === false) problems.push(`${key} is not allowed`);
    } else if (typeof value !== rule.type || (rule.type === "number" && !Number.isFinite(value))) {
      problems.push(`${key} must be a ${rule.type}`);
    } else if (rule.enum && !rule.enum.includes(value)) {
      problems.push(`${key} must be one of ${rule.enum.join(", ")}`);
    }
  }
  return problems;
}

/** Handles one JSON-RPC message: tools/list and tools/call. A notification (no id) gets no response. */
export function handle(message: Request, tools: Tool[] = TOOLS): Response | null {
  const id = message?.id ?? null;
  const fail = (code: number, text: string): Response => ({ jsonrpc: "2.0", id, error: { code, message: text } });
  if (message?.jsonrpc !== "2.0" || typeof message.method !== "string") return fail(INVALID_REQUEST, "Invalid request");
  if (message.id === undefined) return null;
  const reply = (result: unknown): Response => ({ jsonrpc: "2.0", id, result });

  if (message.method === "tools/list") {
    return reply({ tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
  }
  if (message.method === "tools/call") {
    const tool = tools.find((t) => t.name === message.params?.name);
    if (!tool) return fail(INVALID_PARAMS, `Unknown tool: ${message.params?.name}`);
    const args = message.params.arguments ?? {};
    const problems = validateArguments(tool.inputSchema, args);
    if (problems.length) return reply({ content: [{ type: "text", text: `Invalid arguments: ${problems.join("; ")}` }], isError: true });
    try {
      return reply({ content: [{ type: "text", text: tool.run(args) }], isError: false });
    } catch (error) {
      return reply({ content: [{ type: "text", text: `Tool failed: ${(error as Error).message}` }], isError: true });
    }
  }
  return fail(METHOD_NOT_FOUND, `Method not found: ${message.method}`);
}
