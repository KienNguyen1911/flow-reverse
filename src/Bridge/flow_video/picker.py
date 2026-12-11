"""The composer's asset picker ("Chọn một hình ảnh khung" / "Thêm thành phần") — upload half.

Both pickers are the same component: a CDK overlay listing the project's media, with a
"Tải nội dung nghe nhìn lên" button that opens a **native** OS file chooser (there is no
``input[type=file]`` in the DOM) and a "Thêm vào câu lệnh" button that mounts the chosen
item as a chip. The frame picker (``last_frame``) and the ingredients picker (``video_ref``)
differ only in what they list and which tabs they offer, so the upload-and-choose mechanic
lives here once instead of once per caller.

The wait is the part that is easy to get wrong: right after ``set_files`` the row has not
rendered yet, and clicking it while it still says "Đang tải lên …" does nothing. So the
indicator must be *seen* first and *seen to clear* second.
"""

from __future__ import annotations

import time
from pathlib import Path
from typing import Any, Callable, Optional

#: Press the picker's upload button, which hands the click to a NATIVE file chooser.
PRESS_UPLOAD_JS = r"""
() => {
  const n = s => (s || '').replace(/\s+/g, ' ').trim();
  const panes = [...document.querySelectorAll('.cdk-overlay-pane')]
    .filter(p => p.offsetWidth || p.offsetHeight);
  const pane = panes[0];
  if (!pane) return false;
  const btn = [...pane.querySelectorAll('button')]
    .find(b => n(b.innerText).includes('Tải nội dung nghe nhìn lên')
            || n(b.innerText).toLowerCase().includes('upload media'));
  if (!btn) return false;
  btn.click();
  return true;
}
"""

#: True while the picker still shows an in-flight upload ("Đang tải lên …").
UPLOADING_JS = r"""
() => {
  const panes = [...document.querySelectorAll('.cdk-overlay-pane')]
    .filter(p => p.offsetWidth || p.offsetHeight);
  if (!panes.length) return false;
  const t = panes[0].innerText || '';
  return t.includes('Đang tải lên') || /uploading/i.test(t);
}
"""

#: Locate a freshly uploaded row by filename inside the open picker.
FILE_ROW_JS = r"""
(want) => {
  const panes = [...document.querySelectorAll('.cdk-overlay-pane')]
    .filter(p => p.offsetWidth || p.offsetHeight);
  const pane = panes[0];
  if (!pane) return null;
  const rows = [...pane.querySelectorAll('button.asset-item, [role="option"]')];
  const hit = rows.find(r => {
    const t = (r.innerText || '') + ' ' + (r.getAttribute('aria-label') || '');
    return want ? t.includes(want) : true;
  });
  if (!hit) return null;
  const r = hit.getBoundingClientRect();
  return {x: r.x + r.width / 2, y: r.y + r.height / 2,
          text: (hit.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60)};
}
"""

#: "Thêm vào câu lệnh" — mounts the chosen row as a chip on the composer bar.
ADD_TO_PROMPT_JS = r"""
() => {
  const n = s => (s || '').replace(/\s+/g, ' ').trim();
  const btn = [...document.querySelectorAll('button')]
    .find(b => n(b.innerText) === 'Thêm vào câu lệnh' && (b.offsetWidth || b.offsetHeight));
  if (!btn) return null;
  const r = btn.getBoundingClientRect();
  return {x: r.x + r.width / 2, y: r.y + r.height / 2};
}
"""


def add_to_prompt(page: Any, *, settle_ms: int = 2500) -> bool:
    """Click "Thêm vào câu lệnh" if the picker's detail pane is showing.

    The chip mounts asynchronously after the click, so this waits rather than returning the
    moment the click lands — a caller that checks for the chip immediately would see nothing.
    """
    box = page.evaluate(ADD_TO_PROMPT_JS)
    if not box:
        return False
    page.mouse.click(box["x"], box["y"])
    page.wait_for_timeout(settle_ms)
    return True


def upload_file_into_picker(
    page: Any,
    file_path: Path | str,
    *,
    name: Optional[str] = None,
    timeout_s: float = 60.0,
    appear_s: float = 6.0,
    log: Optional[Callable[[str], None]] = None,
) -> bool:
    """Upload ``file_path`` through the open picker and select the row it produced.

    ``name`` is what to look for in the rows afterwards; it defaults to the file name, which
    is what Flow displays when it was given the same name. ``appear_s`` bounds only the wait
    for the upload indicator to show up; ``timeout_s`` bounds the wait for it to clear.

    Returns True when a matching row was clicked. The caller still has to confirm the chip
    mounted — a clicked row is not the same thing as a mounted chip.
    """
    path = Path(file_path)
    if not path.is_file():
        raise FileNotFoundError(f"Không thấy file để tải lên: {path}")

    # The click must happen INSIDE expect_file_chooser, or the native dialog never gets
    # captured and the next step waits on a picker that is not there.
    try:
        with page.expect_file_chooser(timeout=timeout_s * 1000) as fc:
            if not page.evaluate(PRESS_UPLOAD_JS):
                if log:
                    log("Picker không có nút 'Tải nội dung nghe nhìn lên'.")
                # The overlay is open and the caller is about to give up; leaving it up would
                # hide the composer behind a dialog nobody is going to dismiss.
                close_picker(page)
                return False
        fc.value.set_files(str(path))
    except Exception as exc:  # noqa: BLE001 - chooser is best-effort, verified below
        if log:
            log(f"Không mở được hộp chọn file: {exc}")
        close_picker(page)
        return False

    # The row appears as "Đang tải lên <name>" and turns into "<name>" once the upload
    # finishes. Checking only for absence is wrong: right after set_files the indicator has
    # not rendered yet, so a short wait would exit immediately and click a row that is still
    # uploading (which does nothing).
    #
    # The appearance window is short on purpose — a small file may upload before the first
    # poll and then the indicator is never seen at all. Waiting the full ``timeout_s`` for it
    # would stall every instant upload; waiting only ``appear_s`` and then looking for the row
    # anyway handles both cases.
    appear_deadline = time.time() + appear_s
    saw_uploading = False
    while time.time() < appear_deadline:
        if page.evaluate(UPLOADING_JS):
            saw_uploading = True
            break
        page.wait_for_timeout(300)

    if saw_uploading:
        deadline = time.time() + timeout_s
        while time.time() < deadline:
            if not page.evaluate(UPLOADING_JS):
                break
            page.wait_for_timeout(700)
    else:
        # Never appeared: instantly uploaded, or the picker showed a stale list. Let the list
        # render before looking for the row.
        page.wait_for_timeout(1500)

    row = page.evaluate(FILE_ROW_JS, name or path.name)
    if not row:
        if log:
            log(f"Không thấy asset {name or path.name!r} trong picker sau khi tải lên.")
        return False
    page.mouse.click(row["x"], row["y"])
    page.wait_for_timeout(1800)
    return True


def close_picker(page: Any) -> None:
    """Dismiss the picker overlay (also used on every failure path)."""
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)


__all__ = [
    "ADD_TO_PROMPT_JS",
    "FILE_ROW_JS",
    "PRESS_UPLOAD_JS",
    "UPLOADING_JS",
    "add_to_prompt",
    "close_picker",
    "upload_file_into_picker",
]
