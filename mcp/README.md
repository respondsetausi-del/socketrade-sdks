# Socketrade MCP server

An [MCP](https://modelcontextprotocol.io) server for the Socketrade MT5 API. It lets
Claude, Cursor or any MCP client read accounts, positions and history, and place or
close market orders, with one API key.

No dependencies. Node 18 or newer.

## Install

```bash
npm install -g socketrade-mcp
```

Or run it without installing:

```bash
SOCKETRADE_API_KEY=sk_live_... npx socketrade-mcp
```

## Configure

Claude Desktop (`claude_desktop_config.json`) or Cursor (`mcp.json`):

```json
{
  "mcpServers": {
    "socketrade": {
      "command": "npx",
      "args": ["-y", "socketrade-mcp"],
      "env": {
        "SOCKETRADE_API_KEY": "sk_live_..."
      }
    }
  }
}
```

Environment variables:

| Name | Required | Default |
| --- | --- | --- |
| `SOCKETRADE_API_KEY` | yes | — |
| `SOCKETRADE_BASE_URL` | no | `https://api.socketrade.com` |

## Tools

| Tool | What it does |
| --- | --- |
| `socketrade_usage` | Seats bought and used |
| `list_accounts` | Connected MT5 accounts, status and balance |
| `account_status` | Session state for one account — wait for `ready` |
| `get_positions` | Open positions with tickets, prices and profit |
| `get_history` | Closed deals, last 30 days by default |
| `place_order` | Market buy or sell, with optional SL/TP and comment |
| `close_position` | Close by ticket, whole or partial |

Market orders only. Pending orders are not part of the API contract yet.

## Safety

- **Demo first.** Orders are real for the account you connect.
- **A timeout is not a failure.** After a timeout, call `get_positions` before
  retrying; a blind retry can open a second position.
- **One seat, one account.** The key can only touch accounts under its own client.
- The server never logs the key. It is read from the environment at startup.

## Example prompts

- "What is the balance and equity on my Deriv demo?"
- "List my open positions and the profit on each."
- "Close the EURUSD position and confirm it is gone."
- "Show me the last ten closed deals."

## Licence

MIT.
