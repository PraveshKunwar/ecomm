"""Optional chaos middleware for resilience testing.

Enable with FAILURE_INJECTION_RATE=0.3 (30% of inventory/product GETs return 500).
"""
from __future__ import annotations

import os
import random

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse


class FailureInjectionMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        rate = float(os.getenv("FAILURE_INJECTION_RATE", "0") or "0")
        path = request.url.path
        # Inject on product reads and inventory mutations used by checkout
        injectable = path.startswith("/products/") or path.startswith("/inventory/")
        if rate > 0 and injectable and request.method in ("GET", "POST"):
            if random.random() < rate:
                return JSONResponse(
                    status_code=500,
                    content={"detail": "injected failure for resilience testing"},
                )
        return await call_next(request)
