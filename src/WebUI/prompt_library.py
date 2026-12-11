"""Persistent JSON store for user-saved prompts (``configs/prompt_library.json``)."""

from __future__ import annotations

import json
import os
import threading
import time
import uuid
from pathlib import Path
from typing import Any, Literal, Optional

ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_LIBRARY_FILE = ROOT / "configs" / "prompt_library.json"
DEFAULT_MEDIA_DIR = ROOT / "configs" / "prompt_library_media"

PromptCategory = Literal["image", "video", "general"]
VALID_CATEGORIES = ("image", "video", "general")


def _normalize_category(value: Optional[str]) -> PromptCategory:
    v = (value or "general").strip().lower()
    return v if v in VALID_CATEGORIES else "general"  # type: ignore[return-value]


def _normalize_tags(tags: Optional[list[str]]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for raw in tags or []:
        t = str(raw or "").strip()
        if not t:
            continue
        key = t.lower()
        if key not in seen:
            seen.add(key)
            out.append(t)
    return out


class PromptLibraryStore:
    """Thread-safe JSON store for reusable prompts."""

    def __init__(self, path: Optional[Path | str] = None) -> None:
        self.path = Path(path) if path is not None else DEFAULT_LIBRARY_FILE
        self._lock = threading.RLock()
        self._items: list[dict[str, Any]] = []
        self._load()

    def _load(self) -> None:
        with self._lock:
            if not self.path.is_file():
                self._items = []
                return
            try:
                data = json.loads(self.path.read_text(encoding="utf-8"))
                raw_items = data.get("items") if isinstance(data, dict) else data
                if isinstance(raw_items, list):
                    self._items = [dict(x) for x in raw_items if isinstance(x, dict) and x.get("id")]
                else:
                    self._items = []
            except Exception:
                self._items = []

    def _save(self) -> None:
        with self._lock:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            tmp = self.path.with_suffix(".tmp")
            payload = {"version": 1, "items": self._items}
            tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            os.replace(tmp, self.path)

    def list(
        self,
        *,
        category: Optional[str] = None,
        q: Optional[str] = None,
    ) -> list[dict[str, Any]]:
        with self._lock:
            cat = (category or "").strip().lower()
            query = (q or "").strip().lower()
            out: list[dict[str, Any]] = []
            for item in self._items:
                if cat and cat != "all" and str(item.get("category") or "general").lower() != cat:
                    continue
                if query:
                    haystack = " ".join([
                        str(item.get("title") or ""),
                        str(item.get("prompt") or ""),
                        " ".join(str(t) for t in (item.get("tags") or [])),
                    ]).lower()
                    if query not in haystack:
                        continue
                out.append(dict(item))
            out.sort(key=lambda x: int(x.get("updated_at_ms") or 0), reverse=True)
            return out

    def create(
        self,
        *,
        title: str,
        prompt: str,
        category: str = "general",
        tags: Optional[list[str]] = None,
        image_url: Optional[str] = None,
    ) -> dict[str, Any]:
        clean_prompt = (prompt or "").strip()
        if not clean_prompt:
            raise ValueError("Nội dung prompt không được rỗng")
        clean_title = (title or "").strip() or clean_prompt[:48]
        clean_img = (image_url or "").strip() or None
        now_ms = int(time.time() * 1000)
        entry = {
            "id": uuid.uuid4().hex[:12],
            "title": clean_title,
            "prompt": clean_prompt,
            "category": _normalize_category(category),
            "tags": _normalize_tags(tags),
            "image_url": clean_img,
            "created_at_ms": now_ms,
            "updated_at_ms": now_ms,
        }
        with self._lock:
            self._items.insert(0, entry)
            self._save()
        return dict(entry)

    def update(
        self,
        prompt_id: str,
        *,
        title: Optional[str] = None,
        prompt: Optional[str] = None,
        category: Optional[str] = None,
        tags: Optional[list[str]] = None,
        image_url: Optional[str] = None,
    ) -> Optional[dict[str, Any]]:
        with self._lock:
            for item in self._items:
                if item.get("id") == prompt_id:
                    if prompt is not None:
                        clean_prompt = prompt.strip()
                        if not clean_prompt:
                            raise ValueError("Nội dung prompt không được rỗng")
                        item["prompt"] = clean_prompt
                    if title is not None:
                        clean_title = title.strip()
                        item["title"] = clean_title or str(item.get("prompt") or "")[:48]
                    if category is not None:
                        item["category"] = _normalize_category(category)
                    if tags is not None:
                        item["tags"] = _normalize_tags(tags)
                    if image_url is not None:
                        item["image_url"] = image_url.strip() or None
                    item["updated_at_ms"] = int(time.time() * 1000)
                    self._save()
                    return dict(item)
        return None

    def delete(self, prompt_id: str) -> bool:
        with self._lock:
            before = len(self._items)
            self._items = [item for item in self._items if item.get("id") != prompt_id]
            if len(self._items) != before:
                self._save()
                return True
        return False


_store: Optional[PromptLibraryStore] = None
_store_lock = threading.Lock()


def get_prompt_library() -> PromptLibraryStore:
    global _store
    with _store_lock:
        if _store is None:
            _store = PromptLibraryStore()
        return _store
