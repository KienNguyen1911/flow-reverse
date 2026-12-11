from pathlib import Path
from fastapi.testclient import TestClient

from src.WebUI.app import create_app
from src.WebUI.prompt_library import PromptLibraryStore


def test_prompt_library_store_crud_and_filter(tmp_path: Path):
    store = PromptLibraryStore(tmp_path / "prompt_library.json")
    assert store.list() == []

    p1 = store.create(
        title="Room Cowboy Shot",
        prompt="tạo lại giúp tôi ảnh căn phòng, góc eye-level",
        category="image",
        tags=["room", "eye-level"],
    )
    p2 = store.create(
        title="Walk Cycle",
        prompt="Smooth dolly in as model walks forward",
        category="video",
        tags=["dolly"],
    )

    assert len(store.list()) == 2
    assert [x["id"] for x in store.list(category="image")] == [p1["id"]]
    assert [x["id"] for x in store.list(q="dolly")] == [p2["id"]]

    updated = store.update(p1["id"], title="Room Shot v2", tags=["room", "updated"])
    assert updated is not None
    assert updated["title"] == "Room Shot v2"
    assert updated["tags"] == ["room", "updated"]

    assert store.delete(p1["id"]) is True
    assert store.delete(p1["id"]) is False
    assert [x["id"] for x in store.list()] == [p2["id"]]


def test_prompt_library_api_endpoints(tmp_path: Path, monkeypatch):
    store = PromptLibraryStore(tmp_path / "api_prompts.json")
    monkeypatch.setattr("src.WebUI.routes.prompts.get_prompt_library", lambda: store)

    app = create_app(
        out_dir=tmp_path / "out",
        pool_config=tmp_path / "pool.json",
        pool_state=tmp_path / "pool_state.json",
        workspace_file=tmp_path / "workspace.json",
        asset_meta_file=tmp_path / "asset_meta.json",
        delivery_root=tmp_path / "deliveries",
    )
    client = TestClient(app)

    r = client.get("/api/prompts")
    assert r.status_code == 200
    assert r.json()["items"] == []

    r = client.post(
        "/api/prompts",
        json={
            "title": "Test Lookbook",
            "prompt": "Clean studio lighting portrait",
            "category": "image",
            "tags": ["studio"],
        },
    )
    assert r.status_code == 200
    item = r.json()["item"]
    pid = item["id"]

    r = client.put(f"/api/prompts/{pid}", json={"title": "Test Lookbook v2"})
    assert r.status_code == 200
    assert r.json()["item"]["title"] == "Test Lookbook v2"

    r = client.delete(f"/api/prompts/{pid}")
    assert r.status_code == 200
    assert client.get("/api/prompts").json()["items"] == []


def test_prompt_library_upload_and_serve_image(tmp_path: Path, monkeypatch):
    media_dir = tmp_path / "media"
    store = PromptLibraryStore(tmp_path / "api_prompts_img.json")
    monkeypatch.setattr("src.WebUI.routes.prompts.get_prompt_library", lambda: store)
    monkeypatch.setattr("src.WebUI.routes.prompts.DEFAULT_MEDIA_DIR", media_dir)

    app = create_app(
        out_dir=tmp_path / "out",
        pool_config=tmp_path / "pool.json",
        pool_state=tmp_path / "pool_state.json",
        workspace_file=tmp_path / "workspace.json",
        asset_meta_file=tmp_path / "asset_meta.json",
        delivery_root=tmp_path / "deliveries",
    )
    client = TestClient(app)

    r = client.post(
        "/api/prompts/upload-image",
        files={"file": ("sample.png", b"\x89PNG\r\n\x1a\nfakepng", "image/png")},
    )
    assert r.status_code == 200
    img_url = r.json()["image_url"]
    assert img_url.startswith("/api/prompts/media/")

    r = client.get(img_url)
    assert r.status_code == 200
    assert r.content == b"\x89PNG\r\n\x1a\nfakepng"

    r = client.post(
        "/api/prompts",
        json={
            "title": "With Image",
            "prompt": "Room shot",
            "category": "image",
            "image_url": img_url,
        },
    )
    assert r.status_code == 200
    assert r.json()["item"]["image_url"] == img_url
