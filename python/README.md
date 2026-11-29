# Socketrade Python client

Minimal client for the Socketrade MT5 API. Only `requests` is required.

> 0.1.0 is being published to PyPI on 29 November 2026. Until it lands, install from
> source:

```bash
pip install "git+https://github.com/respondsetausi-del/socketrade-sdks.git#subdirectory=python"
```

After the release: `pip install socketrade`.

```python
import os
from socketrade import Socketrade

sr = Socketrade(os.environ["SOCKETRADE_KEY"])

print(sr.usage())

account = sr.add_account(
    number="41299492",
    password=os.environ["MT5_PASSWORD"],
    server="Deriv-Demo",
    name="Demo",
)
sr.connect(account["id"])

print(sr.status(account["id"]))
for p in sr.positions(account["id"])["positions"]:
    print(p["symbol"], p["volume"], p["profit"])

order = sr.order_send(account["id"], "EURUSD", 0.01, "buy")
sr.position_close(account["id"], order["ticket"])
```

- One seat covers one MT5 account.
- Wait for `status == "ready"` before placing an order.
- Use a demo account first.
- The WebSocket streams price ticks; positions and history are REST reads.
- Docs: https://www.socketrade.com/developers
