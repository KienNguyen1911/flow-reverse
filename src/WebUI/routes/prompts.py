"""Prompt Library routes: ``/api/prompts`` CRUD + preview image upload/import/serving."""

from __future__ import annotations

import shutil
import uuid
from pathlib import Path
from typing import Literal, Optional

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from ...Workflows.media_service import resolve_input_path
from ..prompt_library import DEFAULT_MEDIA_DIR, get_prompt_library

ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


class PromptCreateBody(BaseModel):
    title: str = ""
    prompt: str
    category: Literal["image", "video", "general"] = "general"
    tags: list[str] = Field(default_factory=list)
    image_url: Optional[str] = None


class PromptUpdateBody(BaseModel):
    title: Optional[str] = None
    prompt: Optional[str] = None
    category: Optional[Literal["image", "video", "general"]] = None
    tags: Optional[list[str]] = None
    image_url: Optional[str] = None


class PromptImportImageBody(BaseModel):
    source_url: str


def _save_image_bytes(data: bytes, ext: str, media_dir: Path) -> str:
    clean_ext = ext.lower() if ext.lower() in ALLOWED_IMAGE_EXTS else ".png"
    media_dir.mkdir(parents=True, exist_ok=True)
    fname = f"prompt_{uuid.uuid4().hex[:12]}{clean_ext}"
    (media_dir / fname).write_bytes(data)
    return f"/api/prompts/media/{fname}"


def build_router() -> APIRouter:
    router = APIRouter()

    @router.get("/api/prompts")
    def api_prompts_list(category: Optional[str] = None, q: Optional[str] = None):
        store = get_prompt_library()
        return {"items": store.list(category=category, q=q)}

    @router.post("/api/prompts")
    def api_prompts_create(body: PromptCreateBody):
        store = get_prompt_library()
        try:
            item = store.create(
                title=body.title,
                prompt=body.prompt,
                category=body.category,
                tags=body.tags,
                image_url=body.image_url,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        return {"ok": True, "item": item}

    @router.put("/api/prompts/{prompt_id}")
    def api_prompts_update(prompt_id: str, body: PromptUpdateBody):
        store = get_prompt_library()
        try:
            item = store.update(
                prompt_id,
                title=body.title,
                prompt=body.prompt,
                category=body.category,
                tags=body.tags,
                image_url=body.image_url,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        if item is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy prompt đã lưu")
        return {"ok": True, "item": item}

    @router.delete("/api/prompts/{prompt_id}")
    def api_prompts_delete(prompt_id: str):
        store = get_prompt_library()
        if not store.delete(prompt_id):
            raise HTTPException(status_code=404, detail="Không tìm thấy prompt đã lưu")
        return {"ok": True, "id": prompt_id}

    @router.post("/api/prompts/upload-image")
    async def api_prompts_upload_image(file: UploadFile = File(...)):
        ext = Path(file.filename or "image.png").suffix.lower()
        if ext not in ALLOWED_IMAGE_EXTS:
            raise HTTPException(status_code=400, detail="Chỉ hỗ trợ file ảnh (.png, .jpg, .webp, .gif)")
        data = await file.read()
        if not data:
            raise HTTPException(status_code=400, detail="File ảnh rỗng")
        if len(data) > 20 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Ảnh quá lớn (tối đa 20MB)")
        url = _save_image_bytes(data, ext, DEFAULT_MEDIA_DIR)
        return {"ok": True, "image_url": url}

    @router.post("/api/prompts/import-image")
    def api_prompts_import_image(body: PromptImportImageBody):
        src = (body.source_url or "").strip()
        if not src:
            raise HTTPException(status_code=400, detail="Thiếu source_url")
        if src.startswith("/api/prompts/media/"):
            return {"ok": True, "image_url": src}
        resolved = resolve_input_path(src)
        if not resolved.is_file():
            raise HTTPException(status_code=404, detail=f"Không tìm thấy ảnh nguồn: {src}")
        ext = resolved.suffix.lower() if resolved.suffix.lower() in ALLOWED_IMAGE_EXTS else ".png"
        DEFAULT_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
        fname = f"prompt_{uuid.uuid4().hex[:12]}{ext}"
        shutil.copy2(resolved, DEFAULT_MEDIA_DIR / fname)
        return {"ok": True, "image_url": f"/api/prompts/media/{fname}"}

    @router.get("/api/prompts/media/{filename}")
    def api_prompts_media(filename: str):
        safe_name = Path(filename).name
        if not safe_name or safe_name != filename:
            raise HTTPException(status_code=400, detail="Tên file không hợp lệ")
        target = (DEFAULT_MEDIA_DIR / safe_name).resolve()
        if not target.is_file() or target.parent != DEFAULT_MEDIA_DIR.resolve():
            raise HTTPException(status_code=404, detail="Không tìm thấy ảnh")
        return FileResponse(target)

    return router
