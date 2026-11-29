# Socketrade SDKs

Official clients for the [Socketrade](https://www.socketrade.com) MT5 API.

One API for every MetaTrader 5 account your app connects: read balance, positions
and history, place and close orders, and stream live bid/ask ticks. MT5 only.

| Folder | Package | Install |
| --- | --- | --- |
| `python/` | [`socketrade` on PyPI](https://pypi.org/project/socketrade/) | `pip install socketrade` |
| `js/` | [`socketrade` on npm](https://www.npmjs.com/package/socketrade) | `npm install socketrade` |
| `mcp/` | `socketrade-mcp` on npm | `npx socketrade-mcp` |
| `postman/` | Postman collection | import the JSON |

## Quick start

Both clients take your API key and default to `https://api.socketrade.com`:

```python
from socketrade import Socketrade
sr = Socketrade("sk_live_...")
print(sr.usage())
```

```js
import { Socketrade } from "socketrade";
const sr = new Socketrade("sk_live_...");
console.log(await sr.usage());
```

Then add an account, `connect` it, wait for `status == "ready"`, and trade:

```python
account = sr.add_account(number="41299492", password="...", server="Deriv-Demo")
sr.connect(account["id"])
order = sr.order_send(account["id"], "EURUSD", 0.01, "buy")
sr.position_close(account["id"], order["ticket"])
```

- One seat covers one MT5 account.
- Wait for `ready` before placing an order.
- Use a demo account first.
- The WebSocket streams price ticks; positions and history are REST reads.

## Licence

MIT. See `python/LICENSE`. The clients are thin wrappers over the documented HTTP
API; they contain no trading logic and no credentials.
