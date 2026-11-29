#!/usr/bin/env node
/**
 * Socketrade MCP server.
 *
 * Exposes the Socketrade MT5 API as MCP tools over stdio, so Claude, Cursor or any
 * agent can read accounts and place orders. No dependencies: Node 18+ has fetch.
 *
 *   SOCKETRADE_API_KEY=... npx socketrade-mcp
 *
 * Market orders only. A timeout does not mean the order failed; read positions
 * before retrying, which is what the tool descriptions say.
 */

import readline from "node:readline";

const VERSION = "0.1.0";
const BASE = (process.env.SOCKETRADE_BASE_URL || "https://api.socketrade.com").replace(/\/$/, "");
const KEY = process.env.SOCKETRADE_API_KEY || "";

const TOOLS = [
  {
    name: "socketrade_usage",
    description: "Seats bought and used on the Socketrade account behind the API key.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_accounts",
    description: "List the MT5 accounts connected under this API key, with status and balance.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "account_status",
    description: "Session and account state for one MT5 account. Call this before trading: wait for ready.",
    inputSchema: {
      type: "object",
      properties: { account_id: { type: "string", description: "acc_..." } },
      required: ["account_id"],
      additionalProperties: false,
    },
  },
  {
    name: "get_positions",
    description: "Open positions for one account, with ticket, symbol, side, volume, prices and profit.",
    inputSchema: {
      type: "object",
      properties: { account_id: { type: "string" } },
      required: ["account_id"],
      additionalProperties: false,
    },
  },
  {
    name: "get_history",
    description: "Closed deals for one account, newest last. Default window is the last 30 days.",
    inputSchema: {
      type: "object",
      properties: {
        account_id: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 5000, description: "Default 50 here, max 5000" },
      },
      required: ["account_id"],
      additionalProperties: false,
    },
  },
  {
    name: "place_order",
    description:
      "Place a MARKET order. side is buy or sell; operation 0/1 is sent for you. Returns a ticket, or an error. " +
      "If the call times out, do not retry blindly: call get_positions first.",
    inputSchema: {
      type: "object",
      properties: {
        account_id: { type: "string" },
        symbol: { type: "string", description: "Exact symbol on the account, e.g. EURUSD or XAUUSD.mic" },
        side: { type: "string", enum: ["buy", "sell"] },
        volume: { type: "number", minimum: 0.01, description: "Lots, e.g. 0.01" },
        sl: { type: "number" },
        tp: { type: "number" },
        comment: { type: "string", maxLength: 31 },
      },
      required: ["account_id", "symbol", "side", "volume"],
      additionalProperties: false,
    },
  },
  {
    name: "close_position",
    description:
      "Close an open position by ticket. Omit volume to close the whole position. " +
      "The response alone is not proof: call get_positions after.",
    inputSchema: {
      type: "object",
      properties: {
        account_id: { type: "string" },
        ticket: { type: "integer" },
        volume: { type: "number", description: "Partial close in lots; omit for all" },
      },
      required: ["account_id", "ticket"],
      additionalProperties: false,
    },
  },
];

async function api(method, path, body) {
  if (!KEY) throw new Error("SOCKETRADE_API_KEY is not set in the server environment");
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "X-API-Key": KEY,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text.slice(0, 500) };
  }
  if (!res.ok) {
    throw new Error(`${method} ${path} returned ${res.status}: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

function requireString(args, name) {
  const value = args?.[name];
  if (typeof value !== "string" || !value.trim()) throw new Error(`${name} is required`);
  return value.trim();
}

async function runTool(name, args = {}) {
  const id = () => encodeURIComponent(requireString(args, "account_id"));
  switch (name) {
    case "socketrade_usage":
      return api("GET", "/v2/usage");
    case "list_accounts":
      return api("GET", "/v2/accounts");
    case "account_status":
      return api("GET", `/v2/${id()}/status`);
    case "get_positions":
      return api("GET", `/v2/${id()}/positions`);
    case "get_history": {
      const limit = Math.min(Math.max(Number(args.limit) || 50, 1), 5000);
      return api("GET", `/v2/${id()}/history?limit=${limit}`);
    }
    case "place_order": {
      const side = String(args.side || "").toLowerCase();
      if (side !== "buy" && side !== "sell") throw new Error("side must be buy or sell");
      const volume = Number(args.volume);
      if (!Number.isFinite(volume) || volume <= 0) throw new Error("volume must be a positive number");
      const body = {
        symbol: requireString(args, "symbol"),
        volume,
        operation: side === "buy" ? 0 : 1,
      };
      for (const key of ["sl", "tp", "comment"]) {
        if (args[key] !== undefined && args[key] !== null && args[key] !== "") body[key] = args[key];
      }
      return api("POST", `/v2/${id()}/OrderSend`, body);
    }
    case "close_position": {
      const ticket = Number(args.ticket);
      if (!Number.isInteger(ticket) || ticket <= 0) throw new Error("ticket must be a positive integer");
      const body = { ticket };
      if (args.volume !== undefined) body.volume = Number(args.volume);
      return api("POST", `/v2/${id()}/PositionClose`, body);
    }
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });

rl.on("line", async (line) => {
  const raw = line.trim();
  if (!raw) return;
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return;
  }
  if (msg.id === undefined) return; // notification: initialized, cancelled, ...

  try {
    if (msg.method === "initialize") {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "socketrade", version: VERSION },
        },
      });
      return;
    }
    if (msg.method === "ping") {
      send({ jsonrpc: "2.0", id: msg.id, result: {} });
      return;
    }
    if (msg.method === "tools/list") {
      send({ jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } });
      return;
    }
    if (msg.method === "tools/call") {
      const name = msg.params?.name;
      const args = msg.params?.arguments || {};
      try {
        const data = await runTool(name, args);
        send({
          jsonrpc: "2.0",
          id: msg.id,
          result: { content: [{ type: "text", text: JSON.stringify(data) }] },
        });
      } catch (error) {
        send({
          jsonrpc: "2.0",
          id: msg.id,
          result: {
            isError: true,
            content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          },
        });
      }
      return;
    }
    send({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `method not found: ${msg.method}` } });
  } catch (error) {
    send({
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32603, message: error instanceof Error ? error.message : "internal error" },
    });
  }
});

rl.on("close", () => process.exit(0));
