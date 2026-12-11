import { useRef, useState } from "react";
import { ArrowsOut, FilmSlate, UploadSimple } from "@phosphor-icons/react";
import { Spinner } from "../../ui";
import type { PreviewMediaItem } from "../../MediaPreviewModal";
import type { CanvasNode } from "../types";

/**
 * Reference node: click / drop an image **or a clip** to upload it.
 *
 * A clip node is not an image ingredient — it is what a video node mounts as its video
 * reference. So the empty state names both, and the filled state plays the clip instead of
 * showing a broken `<img>`.
 */
export function RefNodeBody({
  n,
  onUpload,
  onPreviewMedia,
}: {
  n: CanvasNode;
  onUpload: (file: File) => void;
  onPreviewMedia?: (item: PreviewMediaItem) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isClip = n.mediaKind === "video";

  const pickFile = (f?: File | null) => {
    if (f) onUpload(f);
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={isClip ? "video/*" : "image/*,video/*"}
        className="hidden"
        onChange={(e) => {
          pickFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOver(false);
          pickFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-ctl border border-dashed bg-panel2 overflow-hidden transition-colors relative group ${
          dragOver ? "border-acc bg-acc/10" : "border-line2 hover:border-acc/60"
        }`}
      >
        {n.fileUrl ? (
          <>
            {isClip ? (
              <video
                src={n.fileUrl}
                controls
                preload="metadata"
                className="w-full max-h-44 bg-ink"
                title="Clip tham chiếu — nối sang node Video (Thành phần) để dùng làm tham chiếu chuyển động"
              />
            ) : (
              <img
                src={n.fileUrl}
                alt="Ảnh tham chiếu"
                onClick={() => fileInputRef.current?.click()}
                className="w-full max-h-44 object-contain cursor-pointer hover:opacity-95 transition-opacity"
                title="Bấm để thay đổi ảnh"
              />
            )}
            <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPreviewMedia?.({
                    url: n.fileUrl!,
                    name: n.fileName || n.label || (isClip ? "Clip tham chiếu" : "Ảnh tham chiếu"),
                    category: isClip ? "video" : "image",
                  });
                }}
                className="grid place-items-center size-7 rounded-ctl bg-ink/80 border border-line2 text-dim hover:text-acc cursor-pointer shadow-sm transition-colors"
                title={isClip ? "Xem clip to" : "Xem ảnh to"}
              >
                <ArrowsOut size={13} weight="bold" />
              </button>
            </div>
          </>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-1.5 py-7 text-mut cursor-pointer"
            title="Bấm hoặc kéo-thả ảnh / video vào đây"
          >
            {n.status === "queued" ? (
              <Spinner size={18} />
            ) : isClip ? (
              <FilmSlate size={22} />
            ) : (
              <UploadSimple size={22} />
            )}
            <span className="text-[11px] font-medium">
              {n.status === "queued"
                ? `Đang upload ${isClip ? "clip" : "ảnh"}…`
                : "Bấm hoặc kéo-thả vào đây"}
            </span>
            <span className="text-[10px]">{isClip ? "MP4 / MOV / WebM" : "PNG / JPG / WebP / MP4"}</span>
          </div>
        )}
      </div>
      {n.fileUrl && (
        <p className="text-[10px] text-mut truncate" title={n.fileName ?? ""}>
          {n.fileName ?? (isClip ? "clip đã upload" : "ảnh đã upload")} — bấm ảnh để thay
        </p>
      )}
    </>
  );
}
