import { useEffect, useMemo, useState } from "react";
import {
  ArrowsClockwise,
  CaretDown,
  CaretRight,
  Check,
  Copy,
  FilmStrip,
  Image as ImageIcon,
  LinkSimple,
  SlidersHorizontal,
  Sparkle,
  Warning,
  X,
} from "@phosphor-icons/react";
import {
  AGE_GROUPS,
  APERTURES,
  BASE_STANCES,
  BG_DENSITIES,
  BROWS_OPTIONS,
  buildImageNegativePrompt,
  buildImagePromptSegments,
  buildRefImagePromptSegments,
  buildVideoNegativePrompt,
  buildVideoPromptSegments,
  CAMERA_ANGLES,
  FACE_ANCHORS,
  FILM_STYLES,
  FOCAL_LENGTHS,
  GAZE_OPTIONS,
  GENDER_ETHNICITY,
  HAIR_STYLES,
  HAND_PLACEMENTS,
  IDENTITY_LOCKS,
  IMAGE_PRESETS,
  INITIAL_IMAGE_STATE,
  INITIAL_REF_IMAGE_STATE,
  INITIAL_VIDEO_STATE,
  LIGHTING_OPTIONS,
  MOUTH_JAW_OPTIONS,
  NEGATIVE_ANATOMY,
  NEGATIVE_FRAMING,
  NEGATIVE_QUALITY,
  NEGATIVE_TEMPORAL,
  OUTFIT_FITS,
  OUTFIT_LOCKS,
  REF_IMAGE_PRESETS,
  REF_SOURCES,
  SHOT_SIZES,
  SKIN_TEXTURES,
  TORSO_ANGLES,
  VIDEO_BEAT1_OPTIONS,
  VIDEO_BEAT2_OPTIONS,
  VIDEO_BEAT3_OPTIONS,
  VIDEO_CAMERA_MOTIONS,
  VIDEO_PACING_OPTIONS,
  VIDEO_PHYSICS_OPTIONS,
  VIDEO_PRESETS,
  WEIGHT_DISTS,
  type ImagePromptState,
  type PromptOption,
  type PromptSegment,
  type RefImagePromptState,
  type VideoPromptState,
} from "./prompt/promptBuilderData";

type BuilderTab = "ref_image" | "image" | "video";

const LS_REF_KEY = "fb_prompt_builder_ref_v1";
const LS_IMG_KEY = "fb_prompt_builder_img_v1";
const LS_VID_KEY = "fb_prompt_builder_vid_v1";

function loadSavedState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function toggleArrayItem(arr: string[], value: string): string[] {
  return arr.includes(value) ? arr.filter((item) => item !== value) : [...arr, value];
}

function SectionCard({
  index,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  index: string;
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="shrink-0 rounded-ctl border border-line bg-panel2/70 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-panel2 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          {open ? (
            <CaretDown size={13} weight="bold" className="text-acc shrink-0" />
          ) : (
            <CaretRight size={13} weight="bold" className="text-mut shrink-0" />
          )}
          <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-line2 text-acc shrink-0">
            {index}
          </span>
          <span className="text-[12.5px] font-bold text-fg truncate">{title}</span>
        </div>
        {summary && (
          <span className="text-[10.5px] text-mut truncate max-w-[46%] font-mono">
            {summary}
          </span>
        )}
      </button>
      {open && <div className="px-3.5 pb-3.5 pt-1 border-t border-line/70 flex flex-col gap-3">{children}</div>}
    </div>
  );
}

function SingleChoiceGroup({
  label,
  options,
  value,
  onChange,
  allowClear = true,
}: {
  label: string;
  options: PromptOption[];
  value: string;
  onChange: (next: string) => void;
  allowClear?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold text-dim">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.id}
              type="button"
              title={opt.hint ? `${opt.value} — ${opt.hint}` : opt.value}
              onClick={() => onChange(active && allowClear ? "" : opt.value)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                active
                  ? "bg-acc/15 border-acc text-acc2 font-semibold"
                  : "bg-panel border-line2 text-dim hover:text-fg hover:border-mut/60"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MultiChoiceGroup({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: PromptOption[];
  values: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold text-dim">
        {label} <span className="text-mut font-normal">(chọn nhiều)</span>
      </span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = values.includes(opt.value);
          return (
            <button
              key={opt.id}
              type="button"
              title={opt.hint ? `${opt.value} — ${opt.hint}` : opt.value}
              onClick={() => onChange(toggleArrayItem(values, opt.value))}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                active
                  ? "bg-acc/15 border-acc text-acc2 font-semibold"
                  : "bg-panel border-line2 text-dim hover:text-fg hover:border-mut/60"
              }`}
            >
              {active && <Check size={10} weight="bold" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CustomInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-semibold text-dim">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 rounded-ctl border border-line2 bg-panel px-2.5 text-[11.5px] text-fg placeholder:text-mut/70 focus:border-acc outline-none"
      />
    </div>
  );
}

export function PromptBuilderModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<BuilderTab>("ref_image");
  const [refState, setRefState] = useState<RefImagePromptState>(() =>
    loadSavedState(LS_REF_KEY, INITIAL_REF_IMAGE_STATE),
  );
  const [imgState, setImgState] = useState<ImagePromptState>(() =>
    loadSavedState(LS_IMG_KEY, INITIAL_IMAGE_STATE),
  );
  const [vidState, setVidState] = useState<VideoPromptState>(() =>
    loadSavedState(LS_VID_KEY, INITIAL_VIDEO_STATE),
  );

  const [openRefSections, setOpenRefSections] = useState<Record<string, boolean>>({
    lock: true,
    shot: true,
    pose: true,
    expr: false,
    env: false,
    cam: false,
  });

  const [openImgSections, setOpenImgSections] = useState<Record<string, boolean>>({
    shot: true,
    subject: true,
    pose: true,
    expr: false,
    outfit: false,
    env: false,
    cam: false,
    neg: false,
  });

  const [openVidSections, setOpenVidSections] = useState<Record<string, boolean>>({
    mode: true,
    timeline: true,
    cam: true,
    neg: false,
  });

  const [copiedKey, setCopiedKey] = useState<"prompt" | "neg" | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LS_REF_KEY, JSON.stringify(refState));
    } catch {
      /* ignore quota */
    }
  }, [refState]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_IMG_KEY, JSON.stringify(imgState));
    } catch {
      /* ignore quota */
    }
  }, [imgState]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_VID_KEY, JSON.stringify(vidState));
    } catch {
      /* ignore quota */
    }
  }, [vidState]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const segments: PromptSegment[] = useMemo(() => {
    if (tab === "ref_image") return buildRefImagePromptSegments(refState);
    if (tab === "image") return buildImagePromptSegments(imgState);
    return buildVideoPromptSegments(vidState);
  }, [tab, refState, imgState, vidState]);

  const finalPrompt = useMemo(
    () => segments.map((s) => s.text).join(tab === "video" ? " " : ". "),
    [segments, tab],
  );

  const negativePrompt = useMemo(() => {
    if (tab === "image") return buildImageNegativePrompt(imgState);
    if (tab === "video") return buildVideoNegativePrompt(vidState);
    return "";
  }, [tab, imgState, vidState]);

  const hasAnglePoseConflict = useMemo(() => {
    const angle = tab === "ref_image" ? refState.cameraAngle : tab === "image" ? imgState.cameraAngle : "";
    const torso = tab === "ref_image" ? refState.torsoAngle : tab === "image" ? imgState.torsoAngle : "";
    return angle.includes("over-the-shoulder") && torso.includes("shoulders squared directly facing");
  }, [tab, refState.cameraAngle, refState.torsoAngle, imgState.cameraAngle, imgState.torsoAngle]);

  if (!open) return null;

  const copyText = async (text: string, key: "prompt" | "neg") => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* clipboard fallback ignored */
    }
  };

  const handleReset = () => {
    if (tab === "ref_image") setRefState(INITIAL_REF_IMAGE_STATE);
    else if (tab === "image") setImgState(INITIAL_IMAGE_STATE);
    else setVidState(INITIAL_VIDEO_STATE);
  };

  const toggleRefSec = (k: string) =>
    setOpenRefSections((prev) => ({ ...prev, [k]: !prev[k] }));

  const toggleImgSec = (k: string) =>
    setOpenImgSections((prev) => ({ ...prev, [k]: !prev[k] }));

  const toggleVidSec = (k: string) =>
    setOpenVidSections((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <div
      className="fixed inset-0 bg-ink/80 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-text"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[92vw] max-w-[1280px] h-[88vh] rounded-panel border border-line bg-panel shadow-2xl flex flex-col overflow-hidden">
        {/* HEADER */}
        <div className="px-5 py-3 border-b border-line bg-panel2/60 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-ctl bg-acc/15 border border-acc/30 grid place-items-center text-acc">
              <SlidersHorizontal size={17} weight="bold" />
            </div>
            <div>
              <h2 className="text-[14.5px] font-bold text-fg leading-tight">
                Prompt Builder — Kiểm soát từng thành phần
              </h2>
              <p className="text-[11px] text-mut">
                Chọn từng mô-đun độc lập để ghép thành prompt Ảnh hoặc Video Timeline chuẩn xác
              </p>
            </div>
          </div>

          {/* MODE TABS */}
          <div className="flex items-center gap-1 p-1 rounded-ctl bg-ink border border-line">
            <button
              type="button"
              onClick={() => setTab("ref_image")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-bold transition-colors cursor-pointer ${
                tab === "ref_image" ? "bg-acc text-accink" : "text-dim hover:text-fg"
              }`}
              title="Dùng khi Node đã cắm Ảnh tham chiếu (#1, #2...) để khóa mặt & trang phục"
            >
              <LinkSimple size={14} weight="bold" />
              <span>Ảnh từ Tham chiếu</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("image")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-bold transition-colors cursor-pointer ${
                tab === "image" ? "bg-acc text-accink" : "text-dim hover:text-fg"
              }`}
              title="Tạo ảnh mới hoàn toàn từ văn bản (không dùng ảnh mẫu)"
            >
              <ImageIcon size={14} weight="bold" />
              <span>Ảnh mới (T2I)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("video")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-bold transition-colors cursor-pointer ${
                tab === "video" ? "bg-acc text-accink" : "text-dim hover:text-fg"
              }`}
            >
              <FilmStrip size={14} weight="bold" />
              <span>Video & Timeline</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-ctl border border-line2 bg-panel2 text-[11.5px] font-semibold text-dim hover:text-fg cursor-pointer"
              title="Đặt lại về mặc định"
            >
              <ArrowsClockwise size={13} />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="size-8 rounded-ctl border border-line2 bg-panel2 grid place-items-center text-mut hover:text-fg cursor-pointer"
              title="Đóng (ESC)"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* BODY: 2 COLUMNS */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT: MODULAR SELECTORS */}
          <div className="lg:col-span-7 min-h-0 h-full overflow-y-auto slim-scroll p-4 flex flex-col gap-3 border-r border-line">
            {/* PRESET BAR */}
            <div className="shrink-0 flex flex-wrap items-center gap-2 pb-1">
              <span className="text-[11px] font-bold text-mut flex items-center gap-1">
                <Sparkle size={12} className="text-acc" />
                Mẫu nhanh:
              </span>
              {tab === "ref_image"
                ? REF_IMAGE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setRefState((prev) => ({ ...prev, ...p.state }))}
                      title={p.desc}
                      className="px-2.5 py-1 rounded-ctl border border-line2 bg-panel2 text-[11px] font-semibold text-dim hover:text-acc hover:border-acc/50 transition-colors cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))
                : tab === "image"
                  ? IMAGE_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setImgState((prev) => ({ ...prev, ...p.state }))}
                        title={p.desc}
                        className="px-2.5 py-1 rounded-ctl border border-line2 bg-panel2 text-[11px] font-semibold text-dim hover:text-acc hover:border-acc/50 transition-colors cursor-pointer"
                      >
                        {p.name}
                      </button>
                    ))
                  : VIDEO_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setVidState((prev) => ({ ...prev, ...p.state }))}
                        title={p.desc}
                        className="px-2.5 py-1 rounded-ctl border border-line2 bg-panel2 text-[11px] font-semibold text-dim hover:text-acc hover:border-acc/50 transition-colors cursor-pointer"
                      >
                        {p.name}
                      </button>
                    ))}
            </div>

            {hasAnglePoseConflict && (
              <div className="shrink-0 rounded-ctl border border-warn/40 bg-warn/10 px-3 py-2 flex items-center gap-2 text-[11px] text-warn">
                <Warning size={15} weight="bold" className="shrink-0" />
                <span>
                  <b>Cảnh báo mâu thuẫn:</b> Bạn đang chọn góc <b>Qua vai (Over-shoulder)</b> nhưng hướng vai lại là <b>Đối diện trực tiếp máy</b>. Hãy đổi hướng vai sang <i>Quay lưng, ngoái đầu</i> hoặc đổi góc máy sang <i>Eye-level</i>.
                </span>
              </div>
            )}

            {tab === "ref_image" ? (
              <>
                <SectionCard
                  index="01"
                  title="Khóa Tham chiếu (Mặt & Trang phục từ ảnh #1)"
                  summary={refState.outfitLock ? "Khóa 100% Mặt + Đồ" : "Chỉ khóa Mặt"}
                  open={openRefSections.lock}
                  onToggle={() => toggleRefSec("lock")}
                >
                  <SingleChoiceGroup
                    label="Nguồn ảnh tham chiếu đang cắm vào Node"
                    options={REF_SOURCES}
                    value={refState.refSource}
                    onChange={(v) => setRefState((s) => ({ ...s, refSource: v }))}
                    allowClear={false}
                  />
                  <label className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-acc2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={refState.antiCollage}
                      onChange={(e) => setRefState((s) => ({ ...s, antiCollage: e.target.checked }))}
                      className="accent-acc size-3.5"
                    />
                    <span>Chống xuất ảnh ghép lưới (Bắt buộc bật khi #1 là Bảng tham khảo)</span>
                  </label>
                  <SingleChoiceGroup
                    label="Mức độ khóa Khuôn mặt (Identity Lock)"
                    options={IDENTITY_LOCKS}
                    value={refState.identityLock}
                    onChange={(v) => setRefState((s) => ({ ...s, identityLock: v }))}
                  />
                  <SingleChoiceGroup
                    label="Mức độ khóa Trang phục (Outfit Lock)"
                    options={OUTFIT_LOCKS}
                    value={refState.outfitLock}
                    onChange={(v) => setRefState((s) => ({ ...s, outfitLock: v }))}
                    allowClear={false}
                  />
                  <CustomInput
                    label="Chi tiết trang phục cần nhấn mạnh giữ nguyên (tùy chọn)"
                    value={refState.outfitLockExtra}
                    onChange={(v) => setRefState((s) => ({ ...s, outfitLockExtra: v }))}
                    placeholder="VD: keep the small chest logo, silver double-zipper, and matching shorts unchanged"
                  />
                </SectionCard>

                <SectionCard
                  index="02"
                  title="Cỡ cảnh & Góc máy mới"
                  summary={[refState.shotSize, refState.cameraAngle].filter(Boolean).join(", ")}
                  open={openRefSections.shot}
                  onToggle={() => toggleRefSec("shot")}
                >
                  <SingleChoiceGroup
                    label="Cỡ cảnh (Shot Size)"
                    options={SHOT_SIZES}
                    value={refState.shotSize}
                    onChange={(v) => setRefState((s) => ({ ...s, shotSize: v }))}
                  />
                  <SingleChoiceGroup
                    label="Góc máy (Camera Angle)"
                    options={CAMERA_ANGLES}
                    value={refState.cameraAngle}
                    onChange={(v) => setRefState((s) => ({ ...s, cameraAngle: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="03"
                  title="Pose & Hành động mới (Không mô tả lại mặt/đồ)"
                  summary={[refState.baseStance, refState.handPlacement].filter(Boolean).join(", ")}
                  open={openRefSections.pose}
                  onToggle={() => toggleRefSec("pose")}
                >
                  <SingleChoiceGroup
                    label="Trạng thái gốc"
                    options={BASE_STANCES}
                    value={refState.baseStance}
                    onChange={(v) => setRefState((s) => ({ ...s, baseStance: v }))}
                  />
                  <SingleChoiceGroup
                    label="Phân bổ trọng tâm"
                    options={WEIGHT_DISTS}
                    value={refState.weightDist}
                    onChange={(v) => setRefState((s) => ({ ...s, weightDist: v }))}
                  />
                  <SingleChoiceGroup
                    label="Hướng xoay vai & đầu"
                    options={TORSO_ANGLES}
                    value={refState.torsoAngle}
                    onChange={(v) => setRefState((s) => ({ ...s, torsoAngle: v }))}
                  />
                  <SingleChoiceGroup
                    label="Vị trí bàn tay"
                    options={HAND_PLACEMENTS}
                    value={refState.handPlacement}
                    onChange={(v) => setRefState((s) => ({ ...s, handPlacement: v }))}
                  />
                  <CustomInput
                    label="Tinh chỉnh tư thế thêm (tùy chọn)"
                    value={refState.poseCustom}
                    onChange={(v) => setRefState((s) => ({ ...s, poseCustom: v }))}
                    placeholder="VD: left hand lightly touching the zipper pull"
                  />
                </SectionCard>

                <SectionCard
                  index="04"
                  title="Biểu cảm & Ánh mắt mới"
                  summary={[refState.gaze, refState.mouthJaw].filter(Boolean).join(", ")}
                  open={openRefSections.expr}
                  onToggle={() => toggleRefSec("expr")}
                >
                  <SingleChoiceGroup
                    label="Hướng nhìn (Gaze)"
                    options={GAZE_OPTIONS}
                    value={refState.gaze}
                    onChange={(v) => setRefState((s) => ({ ...s, gaze: v }))}
                  />
                  <SingleChoiceGroup
                    label="Miệng & Hàm"
                    options={MOUTH_JAW_OPTIONS}
                    value={refState.mouthJaw}
                    onChange={(v) => setRefState((s) => ({ ...s, mouthJaw: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="05"
                  title="Bối cảnh & Ánh sáng mới"
                  summary={refState.environment || refState.lighting}
                  open={openRefSections.env}
                  onToggle={() => toggleRefSec("env")}
                >
                  <CustomInput
                    label="Địa điểm / Bối cảnh mới"
                    value={refState.environment}
                    onChange={(v) => setRefState((s) => ({ ...s, environment: v }))}
                    placeholder="VD: in a minimalist concrete gallery corridor / sunlit rooftop cafe"
                  />
                  <SingleChoiceGroup
                    label="Mật độ nền"
                    options={BG_DENSITIES}
                    value={refState.bgDensity}
                    onChange={(v) => setRefState((s) => ({ ...s, bgDensity: v }))}
                  />
                  <SingleChoiceGroup
                    label="Ánh sáng hòa quyện (Lighting)"
                    options={LIGHTING_OPTIONS}
                    value={refState.lighting}
                    onChange={(v) => setRefState((s) => ({ ...s, lighting: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="06"
                  title="Tiêu cự & Chất ảnh"
                  summary={[refState.focalLength, refState.aperture].filter(Boolean).join(" ")}
                  open={openRefSections.cam}
                  onToggle={() => toggleRefSec("cam")}
                >
                  <SingleChoiceGroup
                    label="Tiêu cự (Focal Length)"
                    options={FOCAL_LENGTHS}
                    value={refState.focalLength}
                    onChange={(v) => setRefState((s) => ({ ...s, focalLength: v }))}
                  />
                  <SingleChoiceGroup
                    label="Khẩu độ (DOF)"
                    options={APERTURES}
                    value={refState.aperture}
                    onChange={(v) => setRefState((s) => ({ ...s, aperture: v }))}
                  />
                  <SingleChoiceGroup
                    label="Chất ảnh"
                    options={FILM_STYLES}
                    value={refState.filmStyle}
                    onChange={(v) => setRefState((s) => ({ ...s, filmStyle: v }))}
                  />
                </SectionCard>
              </>
            ) : tab === "image" ? (
              <>
                <SectionCard
                  index="01"
                  title="Cỡ cảnh & Góc máy (Shot & Angle)"
                  summary={[imgState.shotSize, imgState.cameraAngle].filter(Boolean).join(", ")}
                  open={openImgSections.shot}
                  onToggle={() => toggleImgSec("shot")}
                >
                  <SingleChoiceGroup
                    label="Cỡ cảnh (Shot Size)"
                    options={SHOT_SIZES}
                    value={imgState.shotSize}
                    onChange={(v) => setImgState((s) => ({ ...s, shotSize: v }))}
                  />
                  <SingleChoiceGroup
                    label="Góc máy (Camera Angle)"
                    options={CAMERA_ANGLES}
                    value={imgState.cameraAngle}
                    onChange={(v) => setImgState((s) => ({ ...s, cameraAngle: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="02"
                  title="Chủ thể & Neo khuôn mặt (Subject & Identity)"
                  summary={[imgState.ageGroup, imgState.genderEthnicity].filter(Boolean).join(" ")}
                  open={openImgSections.subject}
                  onToggle={() => toggleImgSec("subject")}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <SingleChoiceGroup
                      label="Độ tuổi"
                      options={AGE_GROUPS}
                      value={imgState.ageGroup}
                      onChange={(v) => setImgState((s) => ({ ...s, ageGroup: v }))}
                    />
                    <SingleChoiceGroup
                      label="Giới tính & Sắc tộc"
                      options={GENDER_ETHNICITY}
                      value={imgState.genderEthnicity}
                      onChange={(v) => setImgState((s) => ({ ...s, genderEthnicity: v }))}
                    />
                  </div>
                  <MultiChoiceGroup
                    label="Điểm neo khuôn mặt (Chống sai mặt)"
                    options={FACE_ANCHORS}
                    values={imgState.faceAnchors}
                    onChange={(v) => setImgState((s) => ({ ...s, faceAnchors: v }))}
                  />
                  <SingleChoiceGroup
                    label="Kiểu tóc"
                    options={HAIR_STYLES}
                    value={imgState.hairStyle}
                    onChange={(v) => setImgState((s) => ({ ...s, hairStyle: v }))}
                  />
                  <MultiChoiceGroup
                    label="Kết cấu da (Chống mặt nhựa)"
                    options={SKIN_TEXTURES}
                    values={imgState.skinTexture}
                    onChange={(v) => setImgState((s) => ({ ...s, skinTexture: v }))}
                  />
                  <CustomInput
                    label="Chi tiết nhận diện thêm (tùy chọn)"
                    value={imgState.subjectCustom}
                    onChange={(v) => setImgState((s) => ({ ...s, subjectCustom: v }))}
                    placeholder="VD: small beauty mark under left eye, wearing thin gold hoop earrings"
                  />
                </SectionCard>

                <SectionCard
                  index="03"
                  title="Pose & Hành động (4 điểm neo cơ thể)"
                  summary={[imgState.baseStance, imgState.handPlacement].filter(Boolean).join(", ")}
                  open={openImgSections.pose}
                  onToggle={() => toggleImgSec("pose")}
                >
                  <SingleChoiceGroup
                    label="Trạng thái gốc (Base Stance)"
                    options={BASE_STANCES}
                    value={imgState.baseStance}
                    onChange={(v) => setImgState((s) => ({ ...s, baseStance: v }))}
                  />
                  <SingleChoiceGroup
                    label="Phân bổ trọng tâm (Weight)"
                    options={WEIGHT_DISTS}
                    value={imgState.weightDist}
                    onChange={(v) => setImgState((s) => ({ ...s, weightDist: v }))}
                  />
                  <SingleChoiceGroup
                    label="Hướng xoay vai & đầu (Torso & Head)"
                    options={TORSO_ANGLES}
                    value={imgState.torsoAngle}
                    onChange={(v) => setImgState((s) => ({ ...s, torsoAngle: v }))}
                  />
                  <SingleChoiceGroup
                    label="Vị trí bàn tay (Chống thừa ngón)"
                    options={HAND_PLACEMENTS}
                    value={imgState.handPlacement}
                    onChange={(v) => setImgState((s) => ({ ...s, handPlacement: v }))}
                  />
                  <CustomInput
                    label="Tinh chỉnh tư thế thêm (tùy chọn)"
                    value={imgState.poseCustom}
                    onChange={(v) => setImgState((s) => ({ ...s, poseCustom: v }))}
                    placeholder="VD: one foot slightly ahead of the other"
                  />
                </SectionCard>

                <SectionCard
                  index="04"
                  title="Biểu cảm & Ánh mắt (Micro-expressions)"
                  summary={[imgState.gaze, imgState.mouthJaw].filter(Boolean).join(", ")}
                  open={openImgSections.expr}
                  onToggle={() => toggleImgSec("expr")}
                >
                  <SingleChoiceGroup
                    label="Hướng nhìn (Gaze)"
                    options={GAZE_OPTIONS}
                    value={imgState.gaze}
                    onChange={(v) => setImgState((s) => ({ ...s, gaze: v }))}
                  />
                  <SingleChoiceGroup
                    label="Lông mày & Trán (Brows)"
                    options={BROWS_OPTIONS}
                    value={imgState.brows}
                    onChange={(v) => setImgState((s) => ({ ...s, brows: v }))}
                  />
                  <SingleChoiceGroup
                    label="Miệng & Hàm (Mouth & Jaw)"
                    options={MOUTH_JAW_OPTIONS}
                    value={imgState.mouthJaw}
                    onChange={(v) => setImgState((s) => ({ ...s, mouthJaw: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="05"
                  title="Trang phục & Chất liệu (Outfit & Styling)"
                  summary={[imgState.outfitFit, imgState.outfitMaterial].filter(Boolean).join(" ")}
                  open={openImgSections.outfit}
                  onToggle={() => toggleImgSec("outfit")}
                >
                  <SingleChoiceGroup
                    label="Form dáng (Fit)"
                    options={OUTFIT_FITS}
                    value={imgState.outfitFit}
                    onChange={(v) => setImgState((s) => ({ ...s, outfitFit: v }))}
                  />
                  <CustomInput
                    label="Món đồ chính, màu sắc & chất liệu"
                    value={imgState.outfitMaterial}
                    onChange={(v) => setImgState((s) => ({ ...s, outfitMaterial: v }))}
                    placeholder="VD: charcoal wool blazer over a white ribbed tank top and pleated trousers"
                  />
                  <CustomInput
                    label="Phụ kiện / Giày / Túi (tùy chọn)"
                    value={imgState.outfitCustom}
                    onChange={(v) => setImgState((s) => ({ ...s, outfitCustom: v }))}
                    placeholder="VD: black leather loafers, minimalist silver watch"
                  />
                </SectionCard>

                <SectionCard
                  index="06"
                  title="Bối cảnh & Độ sâu 3 lớp (Environment)"
                  summary={imgState.background || imgState.bgDensity}
                  open={openImgSections.env}
                  onToggle={() => toggleImgSec("env")}
                >
                  <CustomInput
                    label="Tiền cảnh (Foreground - tùy chọn)"
                    value={imgState.foreground}
                    onChange={(v) => setImgState((s) => ({ ...s, foreground: v }))}
                    placeholder="VD: softly blurred glass railing in the foreground"
                  />
                  <CustomInput
                    label="Trung cảnh (Midground - nơi người mẫu đứng)"
                    value={imgState.midground}
                    onChange={(v) => setImgState((s) => ({ ...s, midground: v }))}
                    placeholder="VD: standing beside a textured concrete column"
                  />
                  <CustomInput
                    label="Hậu cảnh (Background)"
                    value={imgState.background}
                    onChange={(v) => setImgState((s) => ({ ...s, background: v }))}
                    placeholder="VD: minimalist gallery corridor / clean matte gray studio backdrop"
                  />
                  <SingleChoiceGroup
                    label="Mật độ & Độ tách nền"
                    options={BG_DENSITIES}
                    value={imgState.bgDensity}
                    onChange={(v) => setImgState((s) => ({ ...s, bgDensity: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="07"
                  title="Ánh sáng, Tiêu cự & Chất ảnh (Camera & Optics)"
                  summary={[imgState.focalLength, imgState.aperture].filter(Boolean).join(" ")}
                  open={openImgSections.cam}
                  onToggle={() => toggleImgSec("cam")}
                >
                  <SingleChoiceGroup
                    label="Ánh sáng (Lighting)"
                    options={LIGHTING_OPTIONS}
                    value={imgState.lighting}
                    onChange={(v) => setImgState((s) => ({ ...s, lighting: v }))}
                  />
                  <SingleChoiceGroup
                    label="Tiêu cự ống kính (Focal Length)"
                    options={FOCAL_LENGTHS}
                    value={imgState.focalLength}
                    onChange={(v) => setImgState((s) => ({ ...s, focalLength: v }))}
                  />
                  <SingleChoiceGroup
                    label="Khẩu độ (Depth of Field)"
                    options={APERTURES}
                    value={imgState.aperture}
                    onChange={(v) => setImgState((s) => ({ ...s, aperture: v }))}
                  />
                  <SingleChoiceGroup
                    label="Chất ảnh & Màu phim"
                    options={FILM_STYLES}
                    value={imgState.filmStyle}
                    onChange={(v) => setImgState((s) => ({ ...s, filmStyle: v }))}
                  />
                </SectionCard>

                <SectionCard
                  index="NEG"
                  title="Negative Prompt (Tùy chọn theo Model)"
                  summary={imgState.useNegative ? "Đang bật" : "Đang tắt (Khuyên dùng cho Flux/Imagen)"}
                  open={openImgSections.neg}
                  onToggle={() => toggleImgSec("neg")}
                >
                  <label className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-fg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={imgState.useNegative}
                      onChange={(e) => setImgState((s) => ({ ...s, useNegative: e.target.checked }))}
                      className="accent-acc size-3.5"
                    />
                    <span>Bật Negative Prompt (dùng cho SDXL / Kling / ComfyUI)</span>
                  </label>
                  {imgState.useNegative && (
                    <>
                      <MultiChoiceGroup
                        label="Chống lỗi giải phẫu & mặt"
                        options={NEGATIVE_ANATOMY}
                        values={imgState.negativeAnatomy}
                        onChange={(v) => setImgState((s) => ({ ...s, negativeAnatomy: v }))}
                      />
                      <MultiChoiceGroup
                        label="Chống da nhựa & lỗi chất lượng"
                        options={NEGATIVE_QUALITY}
                        values={imgState.negativeQuality}
                        onChange={(v) => setImgState((s) => ({ ...s, negativeQuality: v }))}
                      />
                      <MultiChoiceGroup
                        label="Chống lỗi bố cục"
                        options={NEGATIVE_FRAMING}
                        values={imgState.negativeFraming}
                        onChange={(v) => setImgState((s) => ({ ...s, negativeFraming: v }))}
                      />
                      <CustomInput
                        label="Từ khóa cấm thêm"
                        value={imgState.negativeCustom}
                        onChange={(v) => setImgState((s) => ({ ...s, negativeCustom: v }))}
                        placeholder="VD: harsh flash, extra jewelry"
                      />
                    </>
                  )}
                </SectionCard>
              </>
            ) : (
              <>
                <SectionCard
                  index="01"
                  title="Chế độ & Thời lượng Video"
                  summary={`${vidState.mode.toUpperCase()} • ${vidState.duration}`}
                  open={openVidSections.mode}
                  onToggle={() => toggleVidSec("mode")}
                >
                  <div className="flex flex-wrap gap-3">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-semibold text-dim">Nguồn tạo Video</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVidState((s) => ({ ...s, mode: "i2v" }))}
                          className={`px-3 py-1 rounded-ctl text-[11px] font-semibold border cursor-pointer ${
                            vidState.mode === "i2v"
                              ? "bg-acc/15 border-acc text-acc2"
                              : "bg-panel border-line2 text-dim"
                          }`}
                        >
                          Image-to-Video (Chỉ mô tả chuyển động)
                        </button>
                        <button
                          type="button"
                          onClick={() => setVidState((s) => ({ ...s, mode: "t2v" }))}
                          className={`px-3 py-1 rounded-ctl text-[11px] font-semibold border cursor-pointer ${
                            vidState.mode === "t2v"
                              ? "bg-acc/15 border-acc text-acc2"
                              : "bg-panel border-line2 text-dim"
                          }`}
                        >
                          Text-to-Video (Kèm mô tả cảnh)
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-semibold text-dim">Thời lượng chia nhịp</span>
                      <div className="flex gap-1.5">
                        {(["5s", "8s"] as const).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setVidState((s) => ({ ...s, duration: d }))}
                            className={`px-3 py-1 rounded-ctl text-[11px] font-mono font-bold border cursor-pointer ${
                              vidState.duration === d
                                ? "bg-acc/15 border-acc text-acc2"
                                : "bg-panel border-line2 text-dim"
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {vidState.mode === "t2v" && (
                    <CustomInput
                      label="Mô tả nhân vật & bối cảnh gốc (T2V)"
                      value={vidState.sceneAnchor}
                      onChange={(v) => setVidState((s) => ({ ...s, sceneAnchor: v }))}
                      placeholder="VD: Medium shot of a Vietnamese female model in a charcoal blazer standing in a bright gallery..."
                    />
                  )}
                </SectionCard>

                <SectionCard
                  index="02"
                  title="Timeline Chuyển động (3 Nhịp tuần tự)"
                  summary={`${vidState.beat2Pacing} ${vidState.beat2Action}`}
                  open={openVidSections.timeline}
                  onToggle={() => toggleVidSec("timeline")}
                >
                  <div className="rounded-ctl border border-line bg-panel p-2.5 flex flex-col gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-sky-300">
                      BEAT 1 (0-2s) — Trạng thái mở đầu
                    </span>
                    <SingleChoiceGroup
                      label="Chuyển động vi mô ban đầu"
                      options={VIDEO_BEAT1_OPTIONS}
                      value={vidState.beat1Action}
                      onChange={(v) => setVidState((s) => ({ ...s, beat1Action: v }))}
                    />
                    <CustomInput
                      label="Tùy chỉnh thêm Beat 1"
                      value={vidState.beat1Custom}
                      onChange={(v) => setVidState((s) => ({ ...s, beat1Custom: v }))}
                      placeholder="VD: sunlight shifts softly across her shoulder"
                    />
                  </div>

                  <div className="rounded-ctl border border-line bg-panel p-2.5 flex flex-col gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-emerald-300">
                      BEAT 2 ({vidState.duration === "8s" ? "2-5s" : "2-4s"}) — Hành động chính (Chỉ nên 1 hành động)
                    </span>
                    <SingleChoiceGroup
                      label="Nhịp độ (Pacing)"
                      options={VIDEO_PACING_OPTIONS}
                      value={vidState.beat2Pacing}
                      onChange={(v) => setVidState((s) => ({ ...s, beat2Pacing: v }))}
                    />
                    <SingleChoiceGroup
                      label="Hành động chính"
                      options={VIDEO_BEAT2_OPTIONS}
                      value={vidState.beat2Action}
                      onChange={(v) => setVidState((s) => ({ ...s, beat2Action: v }))}
                    />
                    <CustomInput
                      label="Hoặc tự nhập hành động Beat 2"
                      value={vidState.beat2Custom}
                      onChange={(v) => setVidState((s) => ({ ...s, beat2Custom: v }))}
                      placeholder="VD: slides her left hand into her pocket"
                    />
                  </div>

                  <div className="rounded-ctl border border-line bg-panel p-2.5 flex flex-col gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-violet-300">
                      BEAT 3 ({vidState.duration === "8s" ? "5-8s" : "4-5s"}) — Tư thế & Ánh mắt kết
                    </span>
                    <SingleChoiceGroup
                      label="Kết nhịp"
                      options={VIDEO_BEAT3_OPTIONS}
                      value={vidState.beat3Action}
                      onChange={(v) => setVidState((s) => ({ ...s, beat3Action: v }))}
                    />
                    <CustomInput
                      label="Tùy chỉnh thêm Beat 3"
                      value={vidState.beat3Custom}
                      onChange={(v) => setVidState((s) => ({ ...s, beat3Custom: v }))}
                      placeholder="VD: pauses calmly as the shot settles"
                    />
                  </div>
                </SectionCard>

                <SectionCard
                  index="03"
                  title="Camera & Vật lý phụ (Chống tượng sáp)"
                  summary={vidState.cameraMotion}
                  open={openVidSections.cam}
                  onToggle={() => toggleVidSec("cam")}
                >
                  <SingleChoiceGroup
                    label="Chuyển động Camera (Chọn 1 kiểu duy nhất)"
                    options={VIDEO_CAMERA_MOTIONS}
                    value={vidState.cameraMotion}
                    onChange={(v) => setVidState((s) => ({ ...s, cameraMotion: v }))}
                  />
                  <MultiChoiceGroup
                    label="Vật lý phụ (Secondary Motion)"
                    options={VIDEO_PHYSICS_OPTIONS}
                    values={vidState.physics}
                    onChange={(v) => setVidState((s) => ({ ...s, physics: v }))}
                  />
                  <CustomInput
                    label="Khóa ổn định nhận diện (Consistency Lock)"
                    value={vidState.consistencyLock}
                    onChange={(v) => setVidState((s) => ({ ...s, consistencyLock: v }))}
                    placeholder="consistent facial identity and stable lighting throughout"
                  />
                </SectionCard>

                <SectionCard
                  index="NEG"
                  title="Negative Prompt cho Video"
                  summary={vidState.useNegative ? "Đang bật" : "Đang tắt"}
                  open={openVidSections.neg}
                  onToggle={() => toggleVidSec("neg")}
                >
                  <label className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-fg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vidState.useNegative}
                      onChange={(e) => setVidState((s) => ({ ...s, useNegative: e.target.checked }))}
                      className="accent-acc size-3.5"
                    />
                    <span>Bật Negative Prompt (chống morphing/flicker cho Kling/Wan)</span>
                  </label>
                  {vidState.useNegative && (
                    <>
                      <MultiChoiceGroup
                        label="Lỗi thời gian & Biến dạng (Temporal)"
                        options={NEGATIVE_TEMPORAL}
                        values={vidState.negativeTemporal}
                        onChange={(v) => setVidState((s) => ({ ...s, negativeTemporal: v }))}
                      />
                      <MultiChoiceGroup
                        label="Lỗi giải phẫu & Vật lý"
                        options={NEGATIVE_ANATOMY}
                        values={vidState.negativeAnatomy}
                        onChange={(v) => setVidState((s) => ({ ...s, negativeAnatomy: v }))}
                      />
                      <CustomInput
                        label="Từ khóa cấm thêm"
                        value={vidState.negativeCustom}
                        onChange={(v) => setVidState((s) => ({ ...s, negativeCustom: v }))}
                        placeholder="VD: slow motion blur, camera shake"
                      />
                    </>
                  )}
                </SectionCard>
              </>
            )}
          </div>

          {/* RIGHT: LIVE BREAKDOWN & COPYABLE OUTPUT */}
          <div className="lg:col-span-5 min-h-0 h-full overflow-y-auto slim-scroll p-4 bg-ink/50 flex flex-col gap-4">
            {/* BREAKDOWN */}
            <div className="shrink-0 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[12px] font-bold text-fg uppercase tracking-wider">
                  Cấu trúc Prompt hiện tại ({segments.length} thành phần)
                </h3>
                <span className="text-[10.5px] font-mono text-mut">
                  {finalPrompt.length} ký tự
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                {segments.length === 0 ? (
                  <p className="text-[11.5px] text-mut italic">
                    Chưa có thành phần nào được chọn ở cột bên trái.
                  </p>
                ) : (
                  segments.map((seg) => (
                    <div
                      key={seg.key}
                      className="rounded-ctl border border-line bg-panel px-2.5 py-2 flex flex-col gap-1"
                    >
                      <span
                        className={`self-start px-1.5 py-0.5 rounded border text-[10px] font-bold font-mono ${seg.colorClass}`}
                      >
                        {seg.label}
                      </span>
                      <p className="text-[11.5px] text-dim leading-relaxed font-mono">{seg.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* FINAL PROMPT */}
            <div className="shrink-0 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[12px] font-bold text-fg uppercase tracking-wider">
                  Prompt hoàn chỉnh (Copy dùng ngay)
                </h3>
                <button
                  type="button"
                  onClick={() => void copyText(finalPrompt, "prompt")}
                  disabled={!finalPrompt}
                  className="inline-flex items-center gap-1.5 px-3 h-7 rounded-ctl bg-acc text-accink text-[11.5px] font-bold hover:bg-acc2 transition-colors cursor-pointer disabled:opacity-40"
                >
                  {copiedKey === "prompt" ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}
                  <span>{copiedKey === "prompt" ? "Đã Copy!" : "Copy Prompt"}</span>
                </button>
              </div>
              <textarea
                readOnly
                value={finalPrompt}
                rows={6}
                className="w-full rounded-ctl border border-line2 bg-panel p-3 text-[12px] font-mono text-fg leading-relaxed focus:border-acc outline-none resize-none"
              />
            </div>

            {/* NEGATIVE PROMPT */}
            {negativePrompt && (
              <div className="shrink-0 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12px] font-bold text-err uppercase tracking-wider">
                    Negative Prompt
                  </h3>
                  <button
                    type="button"
                    onClick={() => void copyText(negativePrompt, "neg")}
                    className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-ctl border border-line2 bg-panel2 text-[11px] font-semibold text-dim hover:text-fg cursor-pointer"
                  >
                    {copiedKey === "neg" ? <Check size={12} weight="bold" /> : <Copy size={12} />}
                    <span>{copiedKey === "neg" ? "Đã Copy!" : "Copy Negative"}</span>
                  </button>
                </div>
                <textarea
                  readOnly
                  value={negativePrompt}
                  rows={3}
                  className="w-full rounded-ctl border border-err/30 bg-panel p-2.5 text-[11.5px] font-mono text-dim leading-relaxed outline-none resize-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
