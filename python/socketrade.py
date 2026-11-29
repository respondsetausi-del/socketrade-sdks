"""Minimal Socketrade client.

No dependency beyond requests. One API key, one base URL, one method per call.
Docs: https://www.socketrade.com/developers
"""
from __future__ import annotations

from typing import Any

import requests

__version__ = "0.1.0"

__all__ = ["Socketrade", "SocketradeError"]


class SocketradeError(Exception):
    """A non-2xx answer from the API, with the status and the parsed body."""

    def __init__(self, status: int, body: Any):
        self.status = status
        self.body = body
        super().__init__(f"Socketrade {status}: {body}")


class Socketrade:
    def __init__(
        self,
        api_key: str,
        base: str = "https://api.socketrade.com",
        timeout: float = 30,
    ) -> None:
        if not api_key:
            raise ValueError("api_key is required")
        self.api_key = api_key
        self.base = base.rstrip("/")
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update(
            {"X-API-Key": api_key, "Accept": "application/json"}
        )

    # -- transport -----------------------------------------------------
    def _request(self, method: str, path: str, **kwargs: Any) -> Any:
        res = self.session.request(
            method, f"{self.base}{path}", timeout=self.timeout, **kwargs
        )
        if not res.ok:
            try:
                body: Any = res.json()
            except ValueError:
                body = res.text
            raise SocketradeError(res.status_code, body)
        return res.json() if res.content else {}

    # -- account -------------------------------------------------------
    def usage(self) -> dict:
        """Seats bought and seats used."""
        return self._request("GET", "/v2/usage")

    def add_account(
        self, number: str | int, password: str, server: str, name: str | None = None
    ) -> dict:
        """Add an account. One seat per account. The password is sent once and encrypted."""
        payload = {
            "accountNumber": str(number),
            "accountPassword": password,
            "accountServerHost": server,
        }
        if name:
            payload["name"] = name
        return self._request("POST", "/v2/accounts", json=payload)

    def connect(self, account_id: str) -> dict:
        """Bring the account online. Wait for status == 'ready' before trading."""
        return self._request("POST", f"/v2/accounts/{account_id}/connect")

    # -- read ----------------------------------------------------------
    def status(self, account_id: str) -> dict:
        return self._request("GET", f"/v2/{account_id}/status")

    def positions(self, account_id: str) -> dict:
        return self._request("GET", f"/v2/{account_id}/positions")

    def history(self, account_id: str, **params: Any) -> dict:
        return self._request("GET", f"/v2/{account_id}/history", params=params)

    # -- trade ---------------------------------------------------------
    def order_send(
        self, account_id: str, symbol: str, volume: float, side: str, **extra: Any
    ) -> dict:
        """side is 'buy' or 'sell', sent as operation 0 or 1.

        Extra fields pass through (sl, tp, deviation, magic, comment). Only market orders
        are sent: the v2 contract has no pending-order path today.
        """
        op = {"buy": 0, "sell": 1}.get(str(side).lower())
        if op is None:
            raise ValueError("side must be 'buy' or 'sell'")
        extra.pop("type", None)
        payload = {"symbol": symbol, "volume": volume, **extra, "operation": op}
        return self._request("POST", f"/v2/{account_id}/OrderSend", json=payload)

    def position_close(self, account_id: str, ticket: int) -> dict:
        return self._request(
            "POST", f"/v2/{account_id}/PositionClose", json={"ticket": ticket}
        )
