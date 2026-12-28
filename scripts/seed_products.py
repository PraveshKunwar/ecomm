#!/usr/bin/env python3
"""Seed a LinkedIn-ready product catalog with real product photos.

Safe to re-run. Pass --replace to also soft-delete products not in the catalog.
"""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

AUTH_URL = "http://localhost:8000"
PRODUCTS_URL = "http://localhost:8002"
IMAGE_DIR = Path(__file__).resolve().parent / "seed-images"

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "DemoPass123!"
DEMO_NAME = "Demo Admin"

# Curated catalog — local Unsplash downloads in scripts/seed-images/
CATALOG: list[dict[str, Any]] = [
    {
        "name": "Wireless Bluetooth Headphones",
        "description": "Noise-cancelling over-ear headphones with 30-hour battery and premium sound.",
        "price": 129.99,
        "sku": "SHOT-ELEC-001",
        "stock_quantity": 48,
        "category": "electronics",
        "image": "headphones.jpg",
    },
    {
        "name": "Smartphone 12 Pro",
        "description": "Flagship smartphone with OLED display, triple camera, and all-day battery.",
        "price": 899.00,
        "sku": "SHOT-ELEC-002",
        "stock_quantity": 22,
        "category": "electronics",
        "image": "phone.jpg",
    },
    {
        "name": "Laptop Pro 15",
        "description": "Thin aluminum laptop with 15\" Retina display — built for creators.",
        "price": 1499.00,
        "sku": "SHOT-ELEC-003",
        "stock_quantity": 15,
        "category": "electronics",
        "image": "laptop.jpg",
    },
    {
        "name": "Smart Watch Series 5",
        "description": "Fitness tracking, heart-rate monitor, and always-on display.",
        "price": 299.00,
        "sku": "SHOT-ELEC-004",
        "stock_quantity": 60,
        "category": "electronics",
        "image": "watch.jpg",
    },
    {
        "name": "Wireless Gaming Mouse",
        "description": "Low-latency wireless mouse with RGB lighting and programmable buttons.",
        "price": 79.99,
        "sku": "SHOT-ELEC-005",
        "stock_quantity": 85,
        "category": "electronics",
        "image": "mouse.jpg",
    },
    {
        "name": "Mechanical Keyboard",
        "description": "Tactile switches, aluminum frame, and per-key RGB backlight.",
        "price": 149.00,
        "sku": "SHOT-ELEC-006",
        "stock_quantity": 40,
        "category": "electronics",
        "image": "keyboard.jpg",
    },
    {
        "name": "Cotton Crew T-Shirt",
        "description": "Soft organic cotton tee with a modern fit. Everyday essential.",
        "price": 29.99,
        "sku": "SHOT-CLOTH-001",
        "stock_quantity": 120,
        "category": "clothing",
        "image": "tshirt.jpg",
    },
    {
        "name": "Classic Denim Jeans",
        "description": "Straight-leg denim with stretch — built to last.",
        "price": 69.99,
        "sku": "SHOT-CLOTH-002",
        "stock_quantity": 75,
        "category": "clothing",
        "image": "jeans.jpg",
    },
    {
        "name": "Winter Parka Jacket",
        "description": "Insulated waterproof jacket for cold-weather commuting.",
        "price": 189.00,
        "sku": "SHOT-CLOTH-003",
        "stock_quantity": 35,
        "category": "clothing",
        "image": "jacket.jpg",
    },
    {
        "name": "Leather Sneakers",
        "description": "Minimal white leather sneakers with cushioned sole.",
        "price": 119.00,
        "sku": "SHOT-CLOTH-004",
        "stock_quantity": 55,
        "category": "clothing",
        "image": "sneakers.jpg",
    },
    {
        "name": "The Great Gatsby",
        "description": "F. Scott Fitzgerald classic — hardcover collector edition.",
        "price": 18.99,
        "sku": "SHOT-BOOK-001",
        "stock_quantity": 90,
        "category": "books",
        "image": "book1.jpg",
    },
    {
        "name": "Python Programming Cookbook",
        "description": "Practical recipes for modern Python — from APIs to data science.",
        "price": 44.99,
        "sku": "SHOT-BOOK-002",
        "stock_quantity": 40,
        "category": "books",
        "image": "book2.jpg",
    },
    {
        "name": "Microservices Design Patterns",
        "description": "Patterns for building resilient distributed systems at scale.",
        "price": 52.00,
        "sku": "SHOT-BOOK-003",
        "stock_quantity": 28,
        "category": "books",
        "image": "book3.jpg",
    },
    {
        "name": "Ceramic Pour-Over Set",
        "description": "Handcrafted ceramic dripper and mug for your morning ritual.",
        "price": 48.00,
        "sku": "SHOT-HOME-001",
        "stock_quantity": 42,
        "category": "home",
        "image": "coffee.jpg",
    },
    {
        "name": "Minimal Desk Lamp",
        "description": "Adjustable LED desk lamp with warm/cool temperature control.",
        "price": 64.00,
        "sku": "SHOT-HOME-002",
        "stock_quantity": 38,
        "category": "home",
        "image": "lamp.jpg",
    },
    {
        "name": "Linen Throw Pillow",
        "description": "Soft natural linen pillow cover — stonewashed finish.",
        "price": 34.00,
        "sku": "SHOT-HOME-003",
        "stock_quantity": 70,
        "category": "home",
        "image": "pillow.jpg",
    },
]

CATEGORIES = [
    {"name": "Electronics", "slug": "electronics"},
    {"name": "Clothing", "slug": "clothing"},
    {"name": "Books", "slug": "books"},
    {"name": "Home", "slug": "home"},
]


def request(
    method: str,
    url: str,
    *,
    data: bytes | None = None,
    headers: dict[str, str] | None = None,
    form: dict[str, str] | None = None,
) -> Any:
    hdrs = dict(headers or {})
    body = data
    if form is not None:
        body = urllib.parse.urlencode(form).encode()
        hdrs.setdefault("Content-Type", "application/x-www-form-urlencoded")
    req = urllib.request.Request(url, data=body, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read()
            if not raw:
                return None
            ctype = resp.headers.get("Content-Type", "")
            if "application/json" in ctype:
                return json.loads(raw.decode())
            return raw
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")
        raise RuntimeError(f"{method} {url} -> {e.code}: {detail}") from e


def multipart_create_product(
    token: str,
    fields: dict[str, str],
    image_bytes: bytes,
    filename: str = "product.jpg",
) -> dict[str, Any]:
    boundary = "----SeedBoundary7MA4YWxkTrZu0gW"
    lines: list[bytes] = []
    for key, value in fields.items():
        lines.append(f"--{boundary}".encode())
        lines.append(f'Content-Disposition: form-data; name="{key}"'.encode())
        lines.append(b"")
        lines.append(str(value).encode())
    lines.append(f"--{boundary}".encode())
    lines.append(
        f'Content-Disposition: form-data; name="image"; filename="{filename}"'.encode()
    )
    lines.append(b"Content-Type: image/jpeg")
    lines.append(b"")
    lines.append(image_bytes)
    lines.append(f"--{boundary}--".encode())
    lines.append(b"")
    body = b"\r\n".join(lines)
    return request(
        "POST",
        f"{PRODUCTS_URL}/products/",
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": f"multipart/form-data; boundary={boundary}",
        },
    )


def get_token() -> str:
    # Try login first
    try:
        token = request(
            "POST",
            f"{AUTH_URL}/auth/login",
            form={"username": DEMO_EMAIL, "password": DEMO_PASSWORD},
        )
        return token["access_token"]
    except RuntimeError:
        pass

    token = request(
        "POST",
        f"{AUTH_URL}/auth/register",
        data=json.dumps(
            {
                "email": DEMO_EMAIL,
                "password": DEMO_PASSWORD,
                "full_name": DEMO_NAME,
            }
        ).encode(),
        headers={"Content-Type": "application/json"},
    )
    return token["access_token"]


def ensure_categories(token: str) -> dict[str, str]:
    existing = request("GET", f"{PRODUCTS_URL}/categories/") or []
    by_slug = {c["slug"]: c["id"] for c in existing}
    for cat in CATEGORIES:
        if cat["slug"] in by_slug:
            continue
        created = request(
            "POST",
            f"{PRODUCTS_URL}/categories/",
            data=json.dumps(cat).encode(),
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
        )
        by_slug[created["slug"]] = created["id"]
        print(f"  + category {created['name']}")
    return by_slug


def list_active() -> list[dict[str, Any]]:
    products: list[dict[str, Any]] = []
    while True:
        page = request(
            "GET", f"{PRODUCTS_URL}/products/?limit=100&skip={len(products)}"
        ) or []
        products += page
        if len(page) < 100:
            return products


def deactivate_others(token: str) -> int:
    """Soft-delete active products that are not in the catalog (--replace only)."""
    keep = {item["sku"] for item in CATALOG}
    others = [p for p in list_active() if p["sku"] not in keep]
    for p in others:
        request(
            "DELETE",
            f"{PRODUCTS_URL}/products/{p['id']}",
            headers={"Authorization": f"Bearer {token}"},
        )
    return len(others)


def load_image(filename: str) -> bytes:
    path = IMAGE_DIR / filename
    if not path.exists():
        raise FileNotFoundError(f"Missing {path}")
    data = path.read_bytes()
    if len(data) < 1000:
        raise RuntimeError(f"Image too small: {path} ({len(data)} bytes)")
    return data


def main() -> int:
    print("Authenticating…")
    token = get_token()
    print(f"OK as {DEMO_EMAIL}")

    me = request(
        "GET", f"{AUTH_URL}/users/me", headers={"Authorization": f"Bearer {token}"}
    )
    if not me["is_admin"]:
        print(f"{DEMO_EMAIL} is not an admin. Grant it, then run this again:")
        print(
            "  docker exec postgres-auth psql -U postgres -d auth_db -c "
            f"\"UPDATE users SET is_admin = true WHERE email = '{DEMO_EMAIL}';\""
        )
        return 1

    print("Ensuring categories…")
    categories = ensure_categories(token)

    print("Creating curated products with images…")
    existing = {p["sku"] for p in list_active()}
    created = failed = 0
    for item in CATALOG:
        if item["sku"] in existing:
            print(f"  = {item['name']} (already there)")
            continue
        print(f"  ↓ {item['name']}")
        try:
            img = load_image(item["image"])
        except Exception as e:
            print(f"    ! image load failed: {e}")
            failed += 1
            continue
        fields = {
            "name": item["name"],
            "description": item["description"],
            "price": str(item["price"]),
            "sku": item["sku"],
            "stock_quantity": str(item["stock_quantity"]),
            "category_id": categories[item["category"]],
            "is_active": "true",
        }
        try:
            product = multipart_create_product(
                token, fields, img, filename=item["image"]
            )
        except RuntimeError as e:
            # e.g. the SKU belongs to a soft-deleted product
            print(f"    ! create failed: {e}")
            failed += 1
            continue
        imgs = product.get("images") or []
        print(f"    ✓ {product['sku']}  images={len(imgs)}")
        created += 1

    if "--replace" in sys.argv[1:]:
        if failed:
            print("Skipping --replace because some catalog products failed.")
        else:
            print(f"Soft-deleted {deactivate_others(token)} non-catalog products.")

    remaining = list_active()
    with_images = sum(1 for p in remaining if p.get("images"))
    print(f"\nDone. {created} created, {with_images}/{len(remaining)} active with images.")
    print(f"Login: {DEMO_EMAIL} / {DEMO_PASSWORD}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
