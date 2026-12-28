"""Shared HTTP helpers for inter-service calls (retry optional via env)."""
from __future__ import annotations

import logging
import os
from typing import Any, Optional

import httpx
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
    retry_if_result,
)


logger = logging.getLogger(__name__)


def _retry_enabled() -> bool:
    return os.getenv("ENABLE_HTTP_RETRY", "true").lower() in ("1", "true", "yes")


def products_base_url() -> str:
    return os.getenv("PRODUCTS_SERVICE_URL", "http://products-service:8002").rstrip("/")


class ProductsServiceError(Exception):
    """Raised when products-service returns a non-success or is unreachable."""

    def __init__(self, message: str, status_code: Optional[int] = None):
        super().__init__(message)
        self.status_code = status_code


def _should_retry_response(response: httpx.Response) -> bool:
    return response.status_code >= 500


async def _get_once(url: str, timeout: float = 5.0) -> httpx.Response:
    async with httpx.AsyncClient(timeout=timeout) as client:
        return await client.get(url)


async def _post_once(url: str, json: dict, timeout: float = 5.0) -> httpx.Response:
    async with httpx.AsyncClient(timeout=timeout) as client:
        return await client.post(url, json=json)


async def get_with_optional_retry(url: str, timeout: float = 5.0) -> httpx.Response:
    if not _retry_enabled():
        return await _get_once(url, timeout=timeout)

    @retry(
        reraise=True,
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=0.2, min=0.2, max=2),
        retry=(
            retry_if_exception_type((httpx.TransportError, httpx.TimeoutException))
            | retry_if_result(_should_retry_response)
        ),
    )
    async def _retrying() -> httpx.Response:
        return await _get_once(url, timeout=timeout)

    return await _retrying()


async def post_with_optional_retry(
    url: str, json: dict, timeout: float = 5.0
) -> httpx.Response:
    if not _retry_enabled():
        return await _post_once(url, json=json, timeout=timeout)

    @retry(
        reraise=True,
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=0.2, min=0.2, max=2),
        retry=(
            retry_if_exception_type((httpx.TransportError, httpx.TimeoutException))
            | retry_if_result(_should_retry_response)
        ),
    )
    async def _retrying() -> httpx.Response:
        return await _post_once(url, json=json, timeout=timeout)

    return await _retrying()


async def fetch_product(product_id: str) -> dict[str, Any]:
    url = f"{products_base_url()}/products/{product_id}"
    try:
        response = await get_with_optional_retry(url)
    except Exception as exc:
        raise ProductsServiceError(f"products-service unreachable: {exc}") from exc

    if response.status_code != 200:
        raise ProductsServiceError(
            f"product lookup failed ({response.status_code})",
            status_code=response.status_code,
        )
    return response.json()


async def reserve_stock(product_id: str, quantity: int, order_id: str) -> dict[str, Any]:
    url = f"{products_base_url()}/inventory/{product_id}/reserve"
    try:
        response = await post_with_optional_retry(
            url, json={"quantity": quantity, "order_id": order_id}
        )
    except Exception as exc:
        raise ProductsServiceError(f"reserve failed: {exc}") from exc

    if response.status_code >= 500:
        raise ProductsServiceError(
            f"reserve server error ({response.status_code})",
            status_code=response.status_code,
        )
    if response.status_code != 200:
        detail = response.text
        try:
            detail = response.json().get("detail", detail)
        except Exception:
            pass
        raise ProductsServiceError(str(detail), status_code=response.status_code)
    return response.json()


async def release_stock(product_id: str, quantity: int, order_id: str) -> bool:
    """Safe to repeat. Returns False (and logs) if the stock could not be released."""
    url = f"{products_base_url()}/inventory/{product_id}/release"
    try:
        response = await post_with_optional_retry(
            url,
            json={"quantity": quantity, "order_id": order_id, "reason": "checkout_rollback"},
        )
        response.raise_for_status()
    except Exception:
        logger.exception("release failed: order=%s product=%s", order_id, product_id)
        return False
    return True
