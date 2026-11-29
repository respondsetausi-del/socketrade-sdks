# Socketrade JavaScript client

Minimal client for the Socketrade MT5 API. Node 18+ or a modern browser.

> 0.1.0 is being published to npm on 29 November 2026. Until it lands, clone this
> repository and import from `js/socketrade.js`, or install the tarball from the
> release page.

```js
import { Socketrade } from "socketrade"; // after the npm release


const sr = new Socketrade(process.env.SOCKETRADE_KEY);

console.log(await sr.usage());

const account = await sr.addAccount({
  number: "41299492",
  password: process.env.MT5_PASSWORD,
  server: "Deriv-Demo",
  name: "Demo",
});
await sr.connect(account.id);

console.log(await sr.status(account.id));

const order = await sr.orderSend(account.id, {
  symbol: "EURUSD",
  volume: 0.01,
  type: "buy",
});
await sr.positionClose(account.id, order.ticket);
```

- One seat covers one MT5 account.
- Wait for `status === "ready"` before placing an order.
- Use a demo account first.
- The WebSocket streams price ticks; positions and history are REST reads.
- Docs: https://www.socketrade.com/developers
