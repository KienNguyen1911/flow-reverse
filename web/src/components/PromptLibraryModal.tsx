import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookmarkSimple,
  Check,
  Copy,
  FilmStrip,
  Image as ImageIcon,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Tag,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { api } from "../api";
import type { PromptCategory, SavedPrompt } from "../types";
import { Spinner } from "./ui";

const CATEGORY_LABELS: Record<PromptCategory, string> = {
  image: "Ảnh",
  video: "Video",
  general: "Chung",
};

function CategoryBadge({ category }: { category: PromptCategory }) {
  const cls =
    category === "image"
      ? "border-acc/35 bg-acc/10 text-acc"
      : category === "video"
        ? "border-warn/40 bg-warn/10 text-warn"
        : "border-line2 bg-panel2 text-dim";
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 border text-[10px] font-semibold ${cls}`}>
      {category === "image" && <ImageIcon size={10} />}
      {category === "video" && <FilmStrip size={10} />}
      {CATEGORY_LABELS[category] ?? "Chung"}
    </span>
  );
}

export function PromptLibraryModal({
  open,
  onClose,
  onSelectPrompt,
  initialDraft,
}: {
  open: boolean;
  onClose: () => void;
  /** Khi mở từ node prompt editor: bấm "Dùng prompt" sẽ điền vào node và đóng modal. */
  onSelectPrompt?: (prompt: string) => void;
  /** Mở sẵn form lưu mới với nội dung có sẵn (ví dụ nút "Lưu vào kho" trên node). */
  initialDraft?: {
    prompt: string;
    category?: PromptCategory;
    title?: string;
    imageUrl?: string | null;
  } | null;
}) {
  const [items, setItems] = useState<SavedPrompt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filterCat, setFilterCat] = useState<"all" | PromptCategory>("all");

  // Form tạo / sửa
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [promptText, setPromptText] = useState("");
  const [category, setCategory] = useState<PromptCategory>("general");
  const [tagsRaw, setTagsRaw] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listPrompts({ category: filterCat, q });
      setItems(res.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được kho prompt");
    } finally {
      setLoading(false);
    }
  }, [filterCat, q]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    if (initialDraft?.prompt) {
      setEditingId(null);
      setTitle(initialDraft.title ?? "");
      setPromptText(initialDraft.prompt);
      setCategory(initialDraft.category ?? "general");
      setTagsRaw("");
      setImageUrl(initialDraft.imageUrl ?? null);
      setShowForm(true);
    } else {
      setShowForm(false);
      setEditingId(null);
      setImageUrl(null);
    }
  }, [open, initialDraft]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (zoomImg) setZoomImg(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, zoomImg, onClose]);

  if (!open) return null;

  const openNewForm = () => {
    setEditingId(null);
    setTitle("");
    setPromptText("");
    setCategory(filterCat === "all" ? "image" : filterCat);
    setTagsRaw("");
    setImageUrl(null);
    setShowForm(true);
    setError(null);
  };

  const openEditForm = (item: SavedPrompt) => {
    setEditingId(item.id);
    setTitle(item.title);
    setPromptText(item.prompt);
    setCategory(item.category);
    setTagsRaw((item.tags || []).join(", "));
    setImageUrl(item.image_url ?? null);
    setShowForm(true);
    setError(null);
  };

  const handleUploadFile = async (file: File) => {
    setUploadingImg(true);
    setError(null);
    try {
      const res = await api.uploadPromptImage(file);
      setImageUrl(res.image_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tải ảnh lên thất bại");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleFormPaste = (e: React.ClipboardEvent) => {
    const itemsList = e.clipboardData?.items;
    if (!itemsList) return;
    for (let i = 0; i < itemsList.length; i++) {
      const it = itemsList[i];
      if (it.type.startsWith("image/")) {
        const f = it.getAsFile();
        if (f) {
          e.preventDefault();
          void handleUploadFile(f);
          break;
        }
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) {
      setError("Vui lòng nhập nội dung prompt.");
      return;
    }
    const tags = tagsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setSaving(true);
    setError(null);
    try {
      let finalImageUrl = imageUrl;
      if (finalImageUrl && !finalImageUrl.startsWith("/api/prompts/media/")) {
        try {
          const imp = await api.importPromptImage(finalImageUrl);
          finalImageUrl = imp.image_url;
        } catch {
          // Giữ nguyên URL gốc nếu không import được thành file riêng
        }
      }
      if (editingId) {
        await api.updatePrompt(editingId, {
          title: title.trim(),
          prompt: promptText.trim(),
          category,
          tags,
          image_url: finalImageUrl ?? "",
        });
      } else {
        await api.createPrompt({
          title: title.trim(),
          prompt: promptText.trim(),
          category,
          tags,
          image_url: finalImageUrl,
        });
      }
      setShowForm(false);
      setEditingId(null);
      setImageUrl(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lưu prompt thất bại");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await api.deletePrompt(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xóa prompt thất bại");
    }
  };

  const handleCopy = async (item: SavedPrompt) => {
    try {
      await navigator.clipboard.writeText(item.prompt);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-[880px] h-[86vh] max-h-[86vh] rounded-panel border border-line2 bg-panel shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 h-12 border-b border-line2 bg-panel2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="grid place-items-center size-7 rounded-ctl bg-acc/15 text-acc shrink-0">
              <BookmarkSimple size={15} weight="fill" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[13px] font-bold text-fg truncate">Kho lưu trữ Prompt</h2>
            </div>
            <span className="text-[10.5px] font-semibold text-mut px-1.5 py-0.5 rounded bg-panel border border-line2">
              {items.length} mục
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-ctl bg-acc text-ink text-[11px] font-bold hover:brightness-110 cursor-pointer transition-all"
            >
              <Plus size={12} weight="bold" />
              <span>Lưu prompt mới</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="grid place-items-center size-7 rounded-ctl border border-line2 bg-panel text-dim hover:text-fg cursor-pointer transition-colors"
              title="Đóng (Esc)"
            >
              <X size={13} />
            </button>
          </div>
        </header>

        {/* Filter & Search bar */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-line bg-panel2/50 shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <MagnifyingGlass size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mut" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên, nội dung prompt hoặc tag…"
              className="w-full h-8 pl-8 pr-3 rounded-ctl border border-line2 bg-panel text-[12px] text-fg placeholder:text-mut focus:border-acc outline-none"
            />
          </div>
          <div className="flex items-center gap-1 rounded-ctl border border-line2 bg-panel p-0.5">
            {(
              [
                ["all", "Tất cả"],
                ["image", "Ảnh"],
                ["video", "Video"],
                ["general", "Chung"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilterCat(val)}
                className={`h-6 px-2.5 rounded-[5px] text-[11px] font-semibold transition-colors cursor-pointer ${
                  filterCat === val ? "bg-acc text-ink font-bold" : "text-dim hover:text-fg"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto slim-scroll p-4 flex flex-col gap-3">
          {error && (
            <div className="rounded-ctl border border-err/40 bg-err/10 px-3 py-2 text-[11.5px] text-err">
              {error}
            </div>
          )}

          {showForm && (
            <form
              onSubmit={handleSave}
              onPaste={handleFormPaste}
              className="rounded-panel border border-acc/40 bg-panel2 p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-fg">
                  {editingId ? "Chỉnh sửa prompt" : "Lưu prompt mới vào kho"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="text-[11px] text-mut hover:text-fg cursor-pointer"
                >
                  Hủy
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Tên gợi nhớ (vd: Căn phòng Cowboy shot)"
                  className="sm:col-span-2 h-8 px-2.5 rounded-ctl border border-line2 bg-panel text-[12px] text-fg focus:border-acc outline-none"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PromptCategory)}
                  className="h-8 px-2 rounded-ctl border border-line2 bg-panel text-[12px] text-fg focus:border-acc outline-none cursor-pointer"
                >
                  <option value="image">Ảnh</option>
                  <option value="video">Video</option>
                  <option value="general">Chung</option>
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch">
                {/* Ảnh minh họa */}
                <div className="sm:w-36 shrink-0 flex flex-col gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void handleUploadFile(f);
                    }}
                  />
                  {imageUrl ? (
                    <div className="relative h-28 rounded-ctl border border-line2 bg-ink overflow-hidden group">
                      <img
                        src={imageUrl}
                        alt="Ảnh mẫu"
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() => setZoomImg(imageUrl)}
                      />
                      <button
                        type="button"
                        onClick={() => setImageUrl(null)}
                        className="absolute top-1 right-1 grid place-items-center size-5 rounded bg-black/75 text-white/85 hover:text-err cursor-pointer"
                        title="Xóa ảnh mẫu"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={uploadingImg}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-28 rounded-ctl border border-dashed border-line2 bg-panel/60 hover:border-acc/60 hover:bg-panel flex flex-col items-center justify-center gap-1 text-mut hover:text-acc transition-colors cursor-pointer px-2 text-center"
                      title="Chọn ảnh hoặc dán Ctrl+V vào khung này"
                    >
                      {uploadingImg ? (
                        <Spinner size={16} />
                      ) : (
                        <>
                          <UploadSimple size={16} />
                          <span className="text-[10.5px] font-semibold leading-tight">
                            Chọn ảnh mẫu
                          </span>
                          <span className="text-[9.5px] text-mut">hoặc Ctrl+V</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <textarea
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  rows={4}
                  placeholder="Nhập nội dung prompt cần lưu…"
                  className="flex-1 min-h-[112px] p-2.5 rounded-ctl border border-line2 bg-panel text-[12px] text-fg leading-relaxed focus:border-acc outline-none resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Tag size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mut" />
                  <input
                    type="text"
                    value={tagsRaw}
                    onChange={(e) => setTagsRaw(e.target.value)}
                    placeholder="Tags cách nhau dấu phẩy (vd: lookbook, room, eye-level)"
                    className="w-full h-7 pl-7 pr-2.5 rounded-ctl border border-line2 bg-panel text-[11px] text-fg focus:border-acc outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving || uploadingImg}
                  className="inline-flex items-center gap-1.5 h-7 px-3 rounded-ctl bg-acc text-ink text-[11.5px] font-bold hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? <Spinner size={11} /> : <Check size={12} weight="bold" />}
                  <span>{editingId ? "Cập nhật" : "Lưu vào kho"}</span>
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="py-12 grid place-items-center text-mut text-[12px] gap-2">
              <Spinner size={18} />
              <span>Đang tải kho prompt…</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-mut text-[12px] border border-dashed border-line2 rounded-panel">
              Chưa có prompt nào được lưu{q ? ` khớp với "${q}"` : ""}. Bấm{" "}
              <button
                type="button"
                onClick={openNewForm}
                className="text-acc font-semibold hover:underline cursor-pointer"
              >
                Lưu prompt mới
              </button>{" "}
              để bắt đầu.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-panel border border-line2 bg-panel2/60 p-3 flex gap-3 items-start hover:border-line transition-colors"
                >
                  {item.image_url && (
                    <button
                      type="button"
                      onClick={() => setZoomImg(item.image_url!)}
                      className="shrink-0 w-24 h-24 rounded-ctl border border-line2 bg-ink overflow-hidden cursor-zoom-in hover:border-acc/60 transition-colors"
                      title="Bấm để xem ảnh lớn"
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="text-[12.5px] font-bold text-fg truncate">
                          {item.title}
                        </span>
                        <CategoryBadge category={item.category} />
                        {(item.tags || []).map((t) => (
                          <span
                            key={t}
                            className="rounded px-1.5 py-0.5 bg-panel border border-line text-[10px] text-mut"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onSelectPrompt && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectPrompt(item.prompt);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-ctl bg-acc text-ink text-[10.5px] font-bold hover:brightness-110 cursor-pointer"
                            title="Áp dụng prompt này vào node hiện tại"
                          >
                            <Check size={11} weight="bold" />
                            <span>Dùng prompt</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopy(item)}
                          className="grid place-items-center size-6 rounded-ctl border border-line2 bg-panel text-dim hover:text-fg cursor-pointer"
                          title="Copy prompt"
                        >
                          {copiedId === item.id ? (
                            <Check size={12} className="text-ok" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="grid place-items-center size-6 rounded-ctl border border-line2 bg-panel text-dim hover:text-fg cursor-pointer"
                          title="Sửa"
                        >
                          <PencilSimple size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="grid place-items-center size-6 rounded-ctl border border-line2 bg-panel text-dim hover:text-err cursor-pointer"
                          title="Xóa"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11.5px] text-dim whitespace-pre-wrap break-words leading-relaxed bg-panel/70 rounded-ctl border border-line px-2.5 py-2 max-h-28 overflow-y-auto slim-scroll">
                      {item.prompt}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox xem ảnh lớn */}
      {zoomImg && (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-black/85 p-6"
          onClick={(e) => {
            e.stopPropagation();
            setZoomImg(null);
          }}
        >
          <img
            src={zoomImg}
            alt="Preview"
            className="max-w-full max-h-full rounded-panel border border-line2 object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
