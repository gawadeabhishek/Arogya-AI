from __future__ import annotations

from typing import Any
from app.store import store


def search_indian_medicine(query: str) -> dict[str, Any]:
    q = query.strip().lower()
    if not q:
        return {"found": False, "matches": []}

    scored = []
    tokens = [t for t in q.replace("+", " ").split() if len(t) >= 3]
    for med in store.indian_medicines_ref:
        brand = med["brand_name"].lower()
        salt = med["generic_salt"].lower()
        cat = med["category"].lower()
        haystack = f"{brand} {salt}"

        score = 0
        if q == brand or q == salt:
            score += 100
        elif q in brand or q in salt:
            score += 60
        elif tokens:
            matched_tokens = sum(1 for t in tokens if t in haystack)
            if matched_tokens == len(tokens):
                score += 50 + matched_tokens * 5
            elif matched_tokens > 0:
                score += matched_tokens * 10
        if q in cat:
            score += 5

        if score > 0:
            # Prefer specific exact/multi-token match over shorter generic match
            scored.append((score, med))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    matches = [m for _, m in scored]

    if matches:
        primary = matches[0]
        return {
            "found": True,
            "approved_in_india": primary["approved_in_india"],
            "regulatory_status": primary["regulatory_status"],
            "primary_match": primary,
            "matches": matches,
            "source": "verified_indian_dataset",
        }

    return {
        "found": False,
        "approved_in_india": "Unknown",
        "regulatory_status": "Not Found in Local Reference",
        "primary_match": None,
        "matches": [],
        "source": "verified_indian_dataset",
    }
