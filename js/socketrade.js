/**
 * Minimal Socketrade client for JavaScript.
 *
 * Node 18+ or a modern browser. In a browser, keep the API key on your server;
 * a browser bundle exposes it to anyone who opens devtools.
 */

export class SocketradeError extends Error {
  constructor(status, body) {
    super(`Socketrade ${status}: ${JSON.stringify(body)}`);
    this.name = "SocketradeError";
    this.status = status;
    this.body = body;
  }
}

export class Socketrade {
  constructor(apiKey, { base = "https://api.socketrade.com", timeout = 30000 } = {}) {
    if (!apiKey) throw new Error("apiKey is required");
    this.apiKey = apiKey;
    this.base = base.replace(/\/$/, "");
    this.timeout = timeout;
  }

  async _request(method, path, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);
    try {
      const res = await fetch(`${this.base}${path}`, {
        method,
        headers: {
          "X-API-Key": this.apiKey,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (!res.ok) throw new SocketradeError(res.status, data);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  usage() {
    return this._request("GET", "/v2/usage");
  }

  addAccount({ number, password, server, name }) {
    return this._request("POST", "/v2/accounts", {
      accountNumber: String(number),
      accountPassword: password,
      accountServerHost: server,
      ...(name ? { name } : {}),
    });
  }

  connect(accountId) {
    return this._request("POST", `/v2/accounts/${accountId}/connect`);
  }

  status(accountId) {
    return this._request("GET", `/v2/${accountId}/status`);
  }

  positions(accountId) {
    return this._request("GET", `/v2/${accountId}/positions`);
  }

  history(accountId, params = {}) {
    const q = new URLSearchParams(params).toString();
    return this._request("GET", `/v2/${accountId}/history${q ? `?${q}` : ""}`);
  }

  orderSend(accountId, { symbol, volume, type, ...extra }) {
    const op = type === "buy" ? 0 : type === "sell" ? 1 : null;
    if (op === null) throw new Error('type must be "buy" or "sell"');
    return this._request("POST", `/v2/${accountId}/OrderSend`, {
      symbol,
      volume,
      ...extra,
      operation: op,
    });
  }

  positionClose(accountId, ticket) {
    return this._request("POST", `/v2/${accountId}/PositionClose`, { ticket });
  }
}
