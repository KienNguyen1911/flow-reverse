export interface PromptOption {
  id: string;
  label: string;
  value: string;
  hint?: string;
}

export interface ImagePromptState {
  // 1. Shot & Angle
  shotSize: string;
  cameraAngle: string;
  // 2. Subject & Identity
  ageGroup: string;
  genderEthnicity: string;
  faceAnchors: string[];
  hairStyle: string;
  skinTexture: string[];
  subjectCustom: string;
  // 3. Pose & Action
  baseStance: string;
  weightDist: string;
  torsoAngle: string;
  handPlacement: string;
  poseCustom: string;
  // 4. Expression & Gaze
  gaze: string;
  brows: string;
  mouthJaw: string;
  // 5. Outfit & Styling
  outfitFit: string;
  outfitMaterial: string;
  outfitCustom: string;
  // 6. Environment & Background
  foreground: string;
  midground: string;
  background: string;
  bgDensity: string;
  // 7. Camera, Lighting & Optics
  lighting: string;
  focalLength: string;
  aperture: string;
  filmStyle: string;
  // 8. Negative
  useNegative: boolean;
  negativeAnatomy: string[];
  negativeQuality: string[];
  negativeFraming: string[];
  negativeCustom: string;
}

export interface RefImagePromptState {
  // 1. Reference Lock
  refSource: string;
  antiCollage: boolean;
  identityLock: string;
  outfitLock: string;
  outfitLockExtra: string;
  // 2. Shot & Angle
  shotSize: string;
  cameraAngle: string;
  // 3. New Pose & Action
  baseStance: string;
  weightDist: string;
  torsoAngle: string;
  handPlacement: string;
  poseCustom: string;
  // 4. New Expression
  gaze: string;
  mouthJaw: string;
  // 5. New Environment & Lighting
  environment: string;
  bgDensity: string;
  lighting: string;
  // 6. Camera & Optics
  focalLength: string;
  aperture: string;
  filmStyle: string;
}

export const INITIAL_REF_IMAGE_STATE: RefImagePromptState = {
  refSource: "Using the exact person and outfit shown in reference image #1",
  antiCollage: true,
  identityLock: "preserve 100% of her exact facial identity, features, and hairstyle without any alteration",
  outfitLock: "keep the exact outfit from reference image #1 completely unchanged in silhouette, fit, fabric texture, color, stitching, zippers, prints, and proportions—do not redesign or swap any garment",
  outfitLockExtra: "",
  shotSize: "Cowboy shot",
  cameraAngle: "eye-level",
  baseStance: "standing casually",
  weightDist: "weight shifted onto right hip",
  torsoAngle: "torso angled 30 degrees away from camera, head turned toward lens",
  handPlacement: "hands tucked lightly into trouser pockets",
  poseCustom: "",
  gaze: "direct steady eye contact with the camera",
  mouthJaw: "relaxed jaw, subtle closed-lip smile",
  environment: "in a minimalist concrete gallery corridor",
  bgDensity: "uncluttered background with clean negative space",
  lighting: "soft diffused window light from the left, natural shadows wrapping realistically around the fabric",
  focalLength: "85mm lens",
  aperture: "f/2.8 shallow depth of field",
  filmStyle: "candid editorial photograph, natural skin texture, true-to-life colors",
};

export const REF_SOURCES: PromptOption[] = [
  {
    id: "ref1_sheet",
    label: "1 ảnh Bảng tham khảo (#1 gồm mặt + đồ)",
    value: "Using the exact person and outfit shown in reference image #1",
    hint: "Dùng khi #1 là bảng Reference Sheet / Try-on từ Node trước",
  },
  {
    id: "ref1_2",
    label: "2 ảnh tách biệt (#1 Mặt, #2 Đồ)",
    value: "Using the exact person from reference image #1 wearing the exact outfit from reference image #2",
    hint: "Dùng khi cắm 2 ảnh tham chiếu riêng",
  },
  {
    id: "ref1_person",
    label: "Chỉ lấy Người mẫu (#1), tự phối đồ mới",
    value: "Using the exact person from reference image #1",
  },
];

export const IDENTITY_LOCKS: PromptOption[] = [
  {
    id: "lock_all",
    label: "Khóa 100% Mặt + Tóc",
    value: "preserve 100% of her exact facial identity, features, and hairstyle without any alteration",
  },
  {
    id: "lock_face_only",
    label: "Chỉ khóa Mặt (cho phép đổi tóc)",
    value: "preserve 100% of her exact facial identity and bone structure",
  },
];

export const OUTFIT_LOCKS: PromptOption[] = [
  {
    id: "lock_100",
    label: "Khóa 100% Trang phục (Form, màu, khóa, chữ/họa tiết)",
    value: "keep the exact outfit from reference image #1 completely unchanged in silhouette, fit, fabric texture, color, stitching, zippers, prints, and proportions—do not redesign or swap any garment",
  },
  {
    id: "lock_top",
    label: "Khóa 100% Áo/Khoác trên (tự do quần/giày)",
    value: "keep the exact upper garment from the reference image completely unchanged in fit, fabric, color, and details",
  },
  {
    id: "no_lock",
    label: "Không khóa đồ (đổi trang phục mới)",
    value: "",
  },
];

export const REF_IMAGE_PRESETS: { id: string; name: string; desc: string; state: Partial<RefImagePromptState> }[] = [
  {
    id: "ref_lookbook",
    name: "Lookbook từ Bảng #1 (Khóa 100%)",
    desc: "Chống ghép lưới, giữ nguyên mặt + đồ từ #1, đổi bối cảnh & pose",
    state: INITIAL_REF_IMAGE_STATE,
  },
  {
    id: "ref_back_turn",
    name: "Khai thác mặt sau áo (Ngoái đầu lại)",
    desc: "Dùng mặt sau trong bảng #1, quay lưng và ngoái đầu nhìn máy",
    state: {
      shotSize: "Medium shot",
      cameraAngle: "over-the-shoulder perspective",
      baseStance: "standing casually",
      weightDist: "weight shifted onto left leg with right knee slightly bent",
      torsoAngle: "back mostly turned toward camera to showcase the back design of the outfit, looking back over one shoulder",
      handPlacement: "right hand in pocket, left arm hanging naturally by side",
      gaze: "direct steady eye contact with the camera",
      mouthJaw: "relaxed jaw, subtle closed-lip smile",
      environment: "on a sunlit minimalist terrace with clean stone architecture",
    },
  },
  {
    id: "ref_street",
    name: "Street Style bước đi (35mm)",
    desc: "Giữ nguyên mặt & đồ từ #1, đặt ra đường phố chụp chuyển động",
    state: {
      shotSize: "Full-body shot",
      cameraAngle: "low-angle looking slightly up",
      baseStance: "walking mid-stride toward the camera",
      weightDist: "leaning slightly forward",
      torsoAngle: "torso angled 30 degrees away from camera, head turned toward lens",
      handPlacement: "right hand in pocket, left arm hanging naturally by side",
      environment: "walking along a clean sunlit city sidewalk with soft urban bokeh",
      lighting: "warm golden hour sunlight with natural shadows on clothing and pavement",
      focalLength: "35mm lens",
      aperture: "f/2.8 shallow depth of field",
    },
  },
];

export function buildRefImagePromptSegments(s: RefImagePromptState): PromptSegment[] {
  const segments: PromptSegment[] = [];

  if (s.refSource) {
    segments.push({
      key: "ref",
      label: "1. Nguồn & Chống ghép lưới",
      text: s.antiCollage
        ? `${s.refSource}, generate a single cohesive full-frame photograph (NOT a collage, split-screen, or reference sheet)`
        : s.refSource,
      colorClass: "border-acc/40 bg-acc/10 text-acc2",
    });
  }

  const lockParts = [s.identityLock, s.outfitLock, s.outfitLockExtra.trim()].filter(Boolean).join("; ");
  if (lockParts) {
    segments.push({
      key: "lock",
      label: "2. Khóa Mặt & Trang phục",
      text: lockParts,
      colorClass: "border-amber-500/40 bg-amber-500/10 text-amber-200",
    });
  }

  const shotParts = [s.shotSize, s.cameraAngle].filter(Boolean).join(", ");
  if (shotParts) {
    segments.push({
      key: "shot",
      label: "3. Cỡ cảnh & Góc mới",
      text: shotParts,
      colorClass: "border-sky-500/40 bg-sky-500/10 text-sky-200",
    });
  }

  const poseParts = [s.baseStance, s.weightDist, s.torsoAngle, s.handPlacement, s.poseCustom.trim()]
    .filter(Boolean)
    .join(", ");
  if (poseParts) {
    segments.push({
      key: "pose",
      label: "4. Pose mới",
      text: `Pose: ${poseParts}`,
      colorClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
    });
  }

  const exprParts = [s.gaze, s.mouthJaw].filter(Boolean).join(", ");
  if (exprParts) {
    segments.push({
      key: "expr",
      label: "5. Biểu cảm mới",
      text: `Expression: ${exprParts}`,
      colorClass: "border-violet-500/40 bg-violet-500/10 text-violet-200",
    });
  }

  const envParts = [s.environment.trim(), s.bgDensity, s.lighting].filter(Boolean).join(", ");
  if (envParts) {
    segments.push({
      key: "env",
      label: "6. Bối cảnh & Ánh sáng mới",
      text: `Setting: ${envParts}`,
      colorClass: "border-teal-500/40 bg-teal-500/10 text-teal-200",
    });
  }

  const camParts = [
    s.focalLength || s.aperture ? `shot on ${[s.focalLength, s.aperture].filter(Boolean).join(" at ")}` : "",
    s.filmStyle,
  ]
    .filter(Boolean)
    .join(", ");
  if (camParts) {
    segments.push({
      key: "cam",
      label: "7. Lens & Chất ảnh",
      text: camParts,
      colorClass: "border-rose-500/40 bg-rose-500/10 text-rose-200",
    });
  }

  return segments;
}

export interface VideoPromptState {
  mode: "i2v" | "t2v";
  duration: "5s" | "8s";
  sceneAnchor: string;
  // Timeline Beats
  beat1Action: string;
  beat1Custom: string;
  beat2Action: string;
  beat2Pacing: string;
  beat2Custom: string;
  beat3Action: string;
  beat3Custom: string;
  // Camera & Physics
  cameraMotion: string;
  physics: string[];
  consistencyLock: string;
  // Negative
  useNegative: boolean;
  negativeTemporal: string[];
  negativeAnatomy: string[];
  negativeCustom: string;
}

export const INITIAL_IMAGE_STATE: ImagePromptState = {
  shotSize: "Medium shot",
  cameraAngle: "eye-level",
  ageGroup: "25-year-old",
  genderEthnicity: "Vietnamese female model",
  faceAnchors: ["oval face", "defined jawline", "almond-shaped dark brown eyes"],
  hairStyle: "sleek black bob hair",
  skinTexture: ["natural skin texture", "visible pores"],
  subjectCustom: "",
  baseStance: "standing casually",
  weightDist: "weight shifted onto right hip",
  torsoAngle: "torso angled 30 degrees away from camera, head turned toward lens",
  handPlacement: "hands tucked lightly into trouser pockets",
  poseCustom: "",
  gaze: "eyes looking slightly past the camera",
  brows: "relaxed neutral brows",
  mouthJaw: "relaxed jaw, subtle closed-lip smile",
  outfitFit: "oversized tailored",
  outfitMaterial: "charcoal wool blazer over a white ribbed tank top",
  outfitCustom: "",
  foreground: "",
  midground: "standing beside a textured concrete column",
  background: "minimalist gallery corridor",
  bgDensity: "uncluttered background with clean negative space",
  lighting: "soft diffused window light from the left",
  focalLength: "85mm lens",
  aperture: "f/2.0 shallow depth of field",
  filmStyle: "natural film grain, Kodak Portra 400 color tone",
  useNegative: false,
  negativeAnatomy: ["deformed hands", "extra fingers", "fused fingers", "asymmetrical eyes", "distorted face"],
  negativeQuality: ["plastic skin", "airbrushed", "blurry", "watermark", "text"],
  negativeFraming: ["cropped head", "cluttered background"],
  negativeCustom: "",
};

export const INITIAL_VIDEO_STATE: VideoPromptState = {
  mode: "i2v",
  duration: "5s",
  sceneAnchor: "",
  beat1Action: "stands still looking slightly off-camera, natural blinking and subtle breathing",
  beat1Custom: "",
  beat2Action: "turns her head toward the camera lens",
  beat2Pacing: "slowly and smoothly",
  beat2Custom: "",
  beat3Action: "offers a subtle closed-lip smile and holds eye contact",
  beat3Custom: "",
  cameraMotion: "Slow dolly-in toward the subject",
  physics: ["loose strands of hair swaying gently", "natural fabric drape and subtle movement"],
  consistencyLock: "consistent facial identity and stable lighting throughout",
  useNegative: true,
  negativeTemporal: ["morphing", "flickering", "melting face", "sudden camera jump", "warping background"],
  negativeAnatomy: ["deformed hands", "extra fingers", "unnatural physics"],
  negativeCustom: "",
};

// --- IMAGE OPTIONS ---

export const SHOT_SIZES: PromptOption[] = [
  { id: "ecu", label: "Cận đặc tả (ECU)", value: "Extreme close-up shot", hint: "Chỉ thấy mắt/môi hoặc chi tiết nhỏ" },
  { id: "cu", label: "Cận mặt (CU)", value: "Close-up portrait", hint: "Đầu và vai, rõ biểu cảm" },
  { id: "mcu", label: "Trung cận (MCU)", value: "Medium close-up", hint: "Từ ngực trở lên" },
  { id: "ms", label: "Trung cảnh (MS)", value: "Medium shot", hint: "Từ eo trở lên" },
  { id: "cowboy", label: "Ngang đùi (Cowboy)", value: "Cowboy shot", hint: "Từ giữa đùi trở lên, thấy rõ tay" },
  { id: "full", label: "Toàn thân (Full Body)", value: "Full-body shot", hint: "Thấy từ đầu đến giày" },
  { id: "wide", label: "Cảnh rộng (Wide)", value: "Wide environmental shot", hint: "Người nhỏ, nhấn mạnh bối cảnh" },
];

export const CAMERA_ANGLES: PromptOption[] = [
  { id: "eye", label: "Ngang tầm mắt (Eye-level)", value: "eye-level" },
  { id: "low", label: "Góc thấp (Low-angle)", value: "low-angle looking slightly up", hint: "Tôn dáng cao, quyền lực" },
  { id: "high", label: "Góc cao (High-angle)", value: "high-angle looking slightly down" },
  { id: "ots", label: "Qua vai (Over-shoulder)", value: "over-the-shoulder perspective" },
  { id: "dutch", label: "Nghiêng máy (Dutch)", value: "subtle dutch angle", hint: "Tạo cảm giác editorial phá cách" },
];

export const AGE_GROUPS: PromptOption[] = [
  { id: "20s", label: "20–24 tuổi", value: "22-year-old" },
  { id: "25s", label: "25–29 tuổi", value: "25-year-old" },
  { id: "30s", label: "30–35 tuổi", value: "32-year-old" },
  { id: "40s", label: "40+ tuổi", value: "42-year-old" },
];

export const GENDER_ETHNICITY: PromptOption[] = [
  { id: "vn_f", label: "Nữ Việt Nam", value: "Vietnamese female model" },
  { id: "vn_m", label: "Nam Việt Nam", value: "Vietnamese male model" },
  { id: "ea_f", label: "Nữ Đông Á", value: "East Asian female model" },
  { id: "ea_m", label: "Nam Đông Á", value: "East Asian male model" },
  { id: "eu_f", label: "Nữ Âu Mỹ", value: "Caucasian female model" },
  { id: "eu_m", label: "Nam Âu Mỹ", value: "Caucasian male model" },
];

export const FACE_ANCHORS: PromptOption[] = [
  { id: "oval", label: "Mặt trái xoan", value: "oval face" },
  { id: "jaw", label: "Xương hàm sắc nét", value: "defined jawline" },
  { id: "cheek", label: "Gò má cao", value: "high cheekbones" },
  { id: "almond", label: "Mắt hạnh nhân nâu đậm", value: "almond-shaped dark brown eyes" },
  { id: "brows", label: "Lông mày thẳng tự nhiên", value: "natural straight eyebrows" },
  { id: "nose", label: "Sống mũi cao thanh", value: "refined straight nose bridge" },
];

export const HAIR_STYLES: PromptOption[] = [
  { id: "bob", label: "Tóc bob đen mượt", value: "sleek black bob hair" },
  { id: "long_wave", label: "Tóc dài gợn sóng", value: "long dark wavy hair" },
  { id: "bun", label: "Búi thấp gọn gàng", value: "neat low slick bun" },
  { id: "ponytail", label: "Buộc đuôi ngựa cao", value: "high sleek ponytail" },
  { id: "short_m", label: "Tóc nam tỉa layer", value: "textured short layered black hair" },
  { id: "wind", label: "Tóc xõa bay nhẹ", value: "loose hair with a few wispy strands" },
];

export const SKIN_TEXTURES: PromptOption[] = [
  { id: "nat", label: "Da thật tự nhiên", value: "natural skin texture" },
  { id: "pores", label: "Có lỗ chân lông thật", value: "visible pores" },
  { id: "freckles", label: "Tàn nhang nhẹ", value: "light natural freckles" },
  { id: "dewy", label: "Bóng khỏe (Dewy)", value: "subtle dewy skin sheen" },
  { id: "matte", label: "Lì tự nhiên (Matte)", value: "natural matte complexion" },
];

export const BASE_STANCES: PromptOption[] = [
  { id: "stand", label: "Đứng tự nhiên", value: "standing casually" },
  { id: "lean", label: "Tựa tường nhẹ", value: "leaning casually against a wall" },
  { id: "walk", label: "Đang bước đi", value: "walking mid-stride toward the camera" },
  { id: "sit_stool", label: "Ngồi ghế cao", value: "perched casually on a minimalist stool" },
  { id: "sit_chair", label: "Ngồi tựa ghế", value: "seated comfortably in a modern chair" },
];

export const WEIGHT_DISTS: PromptOption[] = [
  { id: "right", label: "Dồn trọng tâm hông phải", value: "weight shifted onto right hip" },
  { id: "left", label: "Dồn trọng tâm hông trái", value: "weight shifted onto left leg with right knee slightly bent" },
  { id: "balanced", label: "Đứng thẳng cân bằng", value: "balanced upright posture" },
  { id: "forward", label: "Hơi nghiêng người tới trước", value: "leaning slightly forward" },
];

export const TORSO_ANGLES: PromptOption[] = [
  { id: "30deg", label: "Xoay vai 30°, mặt nhìn máy", value: "torso angled 30 degrees away from camera, head turned toward lens" },
  { id: "45deg", label: "Xoay vai 45°, nhìn nghiêng", value: "body angled 45 degrees, head in three-quarter profile" },
  { id: "front", label: "Đối diện trực tiếp", value: "shoulders squared directly facing the camera" },
  { id: "back_turn", label: "Quay lưng, ngoái đầu lại", value: "back mostly turned, looking back over one shoulder" },
];

export const HAND_PLACEMENTS: PromptOption[] = [
  { id: "pockets", label: "Hai tay đút túi quần", value: "hands tucked lightly into trouser pockets" },
  { id: "one_pocket", label: "Tay phải túi quần, tay trái buông", value: "right hand in pocket, left arm hanging naturally by side" },
  { id: "lapel", label: "Một tay chạm nhẹ ve áo", value: "left hand resting lightly on the collar lapel" },
  { id: "crossed", label: "Khoanh tay thả lỏng", value: "arms crossed loosely across torso" },
  { id: "chin", label: "Chống nhẹ cằm", value: "right fingers resting lightly near jawline" },
  { id: "prop", label: "Cầm ly cà phê / túi", value: "holding a leather handbag casually by the strap" },
];

export const GAZE_OPTIONS: PromptOption[] = [
  { id: "direct", label: "Nhìn thẳng ống kính", value: "direct steady eye contact with the camera" },
  { id: "off_cam", label: "Nhìn lơ đãng cạnh máy", value: "eyes looking slightly past the camera" },
  { id: "down", label: "Nhìn xuống tự nhiên", value: "gaze cast softly downward" },
  { id: "side", label: "Liếc sang ngang", value: "eyes glancing off-frame to the side" },
];

export const BROWS_OPTIONS: PromptOption[] = [
  { id: "neutral", label: "Lông mày thả lỏng", value: "relaxed neutral brows" },
  { id: "knitted", label: "Hơi nhíu nhẹ (nghiêm)", value: "brows very slightly knitted in thought" },
  { id: "raised", label: "Hơi nhướn nhẹ 1 bên", value: "one eyebrow subtly raised" },
];

export const MOUTH_JAW_OPTIONS: PromptOption[] = [
  { id: "smirk", label: "Mỉm cười nhẹ khép môi", value: "relaxed jaw, subtle closed-lip smile" },
  { id: "neutral", label: "Mặt lạnh tự nhiên (Editorial)", value: "neutral composed expression, relaxed jaw" },
  { id: "parted", label: "Môi hơi hé tự nhiên", value: "softly parted relaxed lips" },
  { id: "warm", label: "Cười ấm áp vừa phải", value: "gentle natural smile, softened eyelids" },
];

export const OUTFIT_FITS: PromptOption[] = [
  { id: "oversized", label: "Oversized / Form rộng", value: "oversized tailored" },
  { id: "structured", label: "Đứng form / Cấu trúc", value: "structured sharp-shouldered" },
  { id: "relaxed", label: "Thư thái / Rủ mềm", value: "relaxed draped" },
  { id: "fitted", label: "Ôm gọn / Tôn dáng", value: "slim-fitted" },
];

export const BG_DENSITIES: PromptOption[] = [
  { id: "clean", label: "Sạch tối giản (Negative space)", value: "uncluttered background with clean negative space" },
  { id: "soft_blur", label: "Xóa phông mượt", value: "softly out of focus background" },
  { id: "arch", label: "Kiến trúc rõ nét", value: "clean architectural lines in background" },
  { id: "street", label: "Đường phố có chiều sâu", value: "candid urban depth with soft background bokeh" },
];

export const LIGHTING_OPTIONS: PromptOption[] = [
  { id: "window", label: "Ánh sáng cửa sổ dịu", value: "soft diffused window light from the left" },
  { id: "golden", label: "Giờ vàng (Golden Hour)", value: "warm golden hour sunlight with subtle rim light" },
  { id: "overcast", label: "Trời râm tự nhiên (Đều)", value: "soft overcast natural daylight" },
  { id: "studio_3pt", label: "Studio 3 điểm chuyên nghiệp", value: "clean studio key light with subtle rim light separating subject" },
  { id: "hard_sun", label: "Nắng gắt tạo khối sắc nét", value: "hard directional sunlight casting crisp architectural shadows" },
];

export const FOCAL_LENGTHS: PromptOption[] = [
  { id: "24mm", label: "24mm (Rộng)", value: "24mm wide-angle lens" },
  { id: "35mm", label: "35mm (Đời thường/Lookbook)", value: "35mm lens" },
  { id: "50mm", label: "50mm (Mắt người)", value: "50mm prime lens" },
  { id: "85mm", label: "85mm (Chân dung chuẩn)", value: "85mm lens" },
  { id: "135mm", label: "135mm (Nén nền mạnh)", value: "135mm telephoto lens" },
];

export const APERTURES: PromptOption[] = [
  { id: "f14", label: "f/1.4 (Xóa phông mịt)", value: "f/1.4 ultra-shallow depth of field" },
  { id: "f20", label: "f/2.0 (Xóa phông mượt)", value: "f/2.0 shallow depth of field" },
  { id: "f40", label: "f/4.0 (Cân bằng)", value: "f/4.0 balanced depth of field" },
  { id: "f80", label: "f/8.0 (Rõ cả cảnh)", value: "f/8.0 deep focus" },
];

export const FILM_STYLES: PromptOption[] = [
  { id: "portra", label: "Kodak Portra 400 (Ấm tự nhiên)", value: "natural film grain, Kodak Portra 400 color tone" },
  { id: "editorial", label: "Tạp chí Editorial sắc nét", value: "clean editorial photography, true-to-life color grading" },
  { id: "cinematic", label: "Điện ảnh (Anamorphic)", value: "cinematic color grade, subtle halation, 35mm film aesthetic" },
  { id: "bw", label: "Đen trắng tương phản", value: "high-contrast monochrome film photography, Ilford HP5 grain" },
];

// --- VIDEO OPTIONS ---

export const VIDEO_BEAT1_OPTIONS: PromptOption[] = [
  { id: "still", label: "Đứng yên, chớp mắt & thở nhẹ", value: "stands still looking slightly off-camera, natural blinking and subtle breathing" },
  { id: "look_down", label: "Cúi nhìn xuống tay/áo", value: "looks down casually at her sleeve, gentle breeze moving loose hair" },
  { id: "walk_start", label: "Bắt đầu bước đi chậm", value: "begins walking forward at a relaxed steady pace" },
];

export const VIDEO_BEAT2_OPTIONS: PromptOption[] = [
  { id: "turn_head", label: "Quay đầu nhìn vào ống kính", value: "turns her head toward the camera lens" },
  { id: "adjust_collar", label: "Đưa tay chỉnh nhẹ ve áo", value: "lifts her right hand to lightly adjust her blazer lapel" },
  { id: "step_turn", label: "Bước tới và xoay nhẹ vai", value: "takes two steps forward and pivots her shoulders 30 degrees" },
  { id: "hair_tuck", label: "Vén nhẹ tóc ra sau tai", value: "gently tucks a loose strand of hair behind her ear" },
];

export const VIDEO_PACING_OPTIONS: PromptOption[] = [
  { id: "slow", label: "Chậm & mượt (Slowly)", value: "slowly and smoothly" },
  { id: "gentle", label: "Nhẹ nhàng (Gently)", value: "gently and naturally" },
  { id: "steady", label: "Đều nhịp thực tế (Steady)", value: "at a steady real-time pace" },
  { id: "brisk", label: "Dứt khoát (Briskly)", value: "briskly with crisp motion" },
];

export const VIDEO_BEAT3_OPTIONS: PromptOption[] = [
  { id: "smile_hold", label: "Mỉm cười nhẹ & giữ ánh mắt", value: "offers a subtle closed-lip smile and holds eye contact" },
  { id: "glance_away", label: "Liếc nhẹ sang bên & dừng dáng", value: "glances softly off-camera and settles into a poised stance" },
  { id: "nod", label: "Gật đầu nhẹ tự tin", value: "gives a slight confident nod while maintaining expression" },
];

export const VIDEO_CAMERA_MOTIONS: PromptOption[] = [
  { id: "static", label: "Đứng yên hoàn toàn (Static Tripod)", value: "Static locked-off tripod camera, zero camera shake", hint: "Giữ mặt & trang phục ổn định nhất" },
  { id: "dolly_in", label: "Tiến máy êm vào chủ thể (Slow Dolly-In)", value: "Slow dolly-in toward the subject" },
  { id: "dolly_out", label: "Lùi máy êm mở rộng cảnh (Slow Dolly-Out)", value: "Slow smooth dolly-out revealing the environment" },
  { id: "track_back", label: "Đi lùi theo bước chân (Tracking Backward)", value: "Smooth tracking shot moving backward matching the model's stride" },
  { id: "pan_right", label: "Quét ngang nhẹ (Subtle Pan)", value: "Subtle horizontal pan following the subject's movement" },
  { id: "handheld", label: "Cầm tay rung nhẹ chân thực (Handheld)", value: "Gentle handheld micro-shake for documentary realism" },
];

export const VIDEO_PHYSICS_OPTIONS: PromptOption[] = [
  { id: "hair", label: "Tóc bay nhẹ theo gió", value: "loose strands of hair swaying gently" },
  { id: "fabric", label: "Vải áo rủ & lay động tự nhiên", value: "natural fabric drape and subtle movement" },
  { id: "blink", label: "Chớp mắt tự nhiên", value: "natural occasional blinking" },
  { id: "shadow", label: "Ánh sáng & bóng đổ đồng nhất", value: "consistent shadows and natural light reflections" },
];

// --- NEGATIVE OPTIONS ---

export const NEGATIVE_ANATOMY: PromptOption[] = [
  { id: "hands", label: "Lỗi bàn tay", value: "deformed hands" },
  { id: "fingers", label: "Thừa ngón tay", value: "extra fingers" },
  { id: "fused", label: "Dính ngón tay", value: "fused fingers" },
  { id: "eyes", label: "Mắt lệch", value: "asymmetrical eyes" },
  { id: "face", label: "Méo mặt", value: "distorted face" },
  { id: "limbs", label: "Thừa/lệch chi", value: "extra limbs, unnatural body proportions" },
];

export const NEGATIVE_QUALITY: PromptOption[] = [
  { id: "plastic", label: "Da nhựa (Plastic skin)", value: "plastic skin" },
  { id: "airbrush", label: "Cà da quá đà", value: "airbrushed, waxy texture" },
  { id: "blurry", label: "Mờ nhòe", value: "blurry, low resolution" },
  { id: "watermark", label: "Chữ / Watermark", value: "watermark, text, logo" },
  { id: "oversat", label: "Cháy màu", value: "oversaturated" },
];

export const NEGATIVE_FRAMING: PromptOption[] = [
  { id: "crop", label: "Cắt mất đầu", value: "cropped head" },
  { id: "clutter", label: "Nền rối rắm", value: "cluttered background" },
];

export const NEGATIVE_TEMPORAL: PromptOption[] = [
  { id: "morph", label: "Biến dạng (Morphing)", value: "morphing" },
  { id: "flicker", label: "Nhấp nháy (Flicker)", value: "flickering" },
  { id: "melt", label: "Chảy mặt", value: "melting face" },
  { id: "jump", label: "Giật khung / Nhảy cam", value: "sudden camera jump, frame skipping" },
  { id: "warp", label: "Méó nền", value: "warping background" },
];

// --- PRESETS ---

export const IMAGE_PRESETS: { id: string; name: string; desc: string; state: Partial<ImagePromptState> }[] = [
  {
    id: "lookbook_studio",
    name: "Lookbook Studio tối giản",
    desc: "85mm, ánh sáng studio dịu, phông sạch",
    state: INITIAL_IMAGE_STATE,
  },
  {
    id: "street_editorial",
    name: "Street Editorial (35mm)",
    desc: "Ngoại cảnh phố, bước đi, nắng chiều",
    state: {
      shotSize: "Full-body shot",
      cameraAngle: "low-angle looking slightly up",
      baseStance: "walking mid-stride toward the camera",
      weightDist: "leaning slightly forward",
      torsoAngle: "torso angled 30 degrees away from camera, head turned toward lens",
      handPlacement: "right hand in pocket, left arm hanging naturally by side",
      gaze: "direct steady eye contact with the camera",
      mouthJaw: "neutral composed expression, relaxed jaw",
      outfitFit: "structured sharp-shouldered",
      outfitMaterial: "trench coat in sand beige over wide-leg black trousers",
      midground: "walking across a sunlit pedestrian crosswalk",
      background: "modern European-style street facades",
      bgDensity: "candid urban depth with soft background bokeh",
      lighting: "warm golden hour sunlight with subtle rim light",
      focalLength: "35mm lens",
      aperture: "f/2.8 shallow depth of field",
      filmStyle: "cinematic color grade, subtle halation, 35mm film aesthetic",
    },
  },
  {
    id: "beauty_cu",
    name: "Chân dung cận mặt (Beauty)",
    desc: "Close-up 85mm f/1.8, đặc tả da thật & mắt",
    state: {
      shotSize: "Close-up portrait",
      cameraAngle: "eye-level",
      skinTexture: ["natural skin texture", "visible pores", "subtle dewy skin sheen"],
      baseStance: "standing casually",
      weightDist: "balanced upright posture",
      torsoAngle: "shoulders squared directly facing the camera",
      handPlacement: "right fingers resting lightly near jawline",
      gaze: "direct steady eye contact with the camera",
      brows: "relaxed neutral brows",
      mouthJaw: "softly parted relaxed lips",
      midground: "",
      background: "clean matte warm-beige studio backdrop",
      bgDensity: "uncluttered background with clean negative space",
      lighting: "soft diffused window light from the left",
      focalLength: "85mm lens",
      aperture: "f/1.8 shallow depth of field",
      filmStyle: "clean editorial photography, true-to-life color grading",
    },
  },
];

export const VIDEO_PRESETS: { id: string; name: string; desc: string; state: Partial<VideoPromptState> }[] = [
  {
    id: "i2v_turn_smile",
    name: "I2V 5s: Quay đầu & Mỉm cười",
    desc: "An toàn nhất cho giữ mặt, camera dolly-in nhẹ",
    state: INITIAL_VIDEO_STATE,
  },
  {
    id: "i2v_walk_lookbook",
    name: "I2V 8s: Bước đi Lookbook",
    desc: "Tracking lùi theo bước chân, áo bay tự nhiên",
    state: {
      mode: "i2v",
      duration: "8s",
      beat1Action: "begins walking forward at a relaxed steady pace",
      beat2Action: "takes two steps forward and pivots her shoulders 30 degrees",
      beat2Pacing: "at a steady real-time pace",
      beat3Action: "glances softly off-camera and settles into a poised stance",
      cameraMotion: "Smooth tracking shot moving backward matching the model's stride",
      physics: ["loose strands of hair swaying gently", "natural fabric drape and subtle movement", "consistent shadows and natural light reflections"],
    },
  },
];

export interface PromptSegment {
  key: string;
  label: string;
  text: string;
  colorClass: string;
}

export function buildImagePromptSegments(s: ImagePromptState): PromptSegment[] {
  const segments: PromptSegment[] = [];

  const shotParts = [s.shotSize, s.cameraAngle].filter(Boolean).join(", ");
  if (shotParts) {
    segments.push({ key: "shot", label: "1. Cỡ cảnh & Góc", text: shotParts, colorClass: "border-sky-500/40 bg-sky-500/10 text-sky-200" });
  }

  const subjectParts = [
    [s.ageGroup, s.genderEthnicity].filter(Boolean).join(" "),
    s.faceAnchors.length ? `with ${s.faceAnchors.join(", ")}` : "",
    s.hairStyle,
    s.skinTexture.join(", "),
    s.subjectCustom.trim(),
  ]
    .filter(Boolean)
    .join(", ");
  if (subjectParts) {
    segments.push({ key: "subject", label: "2. Chủ thể & Mặt", text: subjectParts, colorClass: "border-acc/40 bg-acc/10 text-acc2" });
  }

  const poseParts = [s.baseStance, s.weightDist, s.torsoAngle, s.handPlacement, s.poseCustom.trim()]
    .filter(Boolean)
    .join(", ");
  if (poseParts) {
    segments.push({ key: "pose", label: "3. Pose & Tay", text: poseParts, colorClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" });
  }

  const exprParts = [s.gaze, s.brows, s.mouthJaw].filter(Boolean).join(", ");
  if (exprParts) {
    segments.push({ key: "expr", label: "4. Biểu cảm", text: exprParts, colorClass: "border-violet-500/40 bg-violet-500/10 text-violet-200" });
  }

  const outfitParts = [
    s.outfitFit || s.outfitMaterial ? `wearing ${[s.outfitFit, s.outfitMaterial].filter(Boolean).join(" ")}` : "",
    s.outfitCustom.trim(),
  ]
    .filter(Boolean)
    .join(", ");
  if (outfitParts) {
    segments.push({ key: "outfit", label: "5. Trang phục", text: outfitParts, colorClass: "border-amber-500/40 bg-amber-500/10 text-amber-200" });
  }

  const envParts = [s.foreground, s.midground, s.background, s.bgDensity].filter(Boolean).join(", ");
  if (envParts) {
    segments.push({ key: "env", label: "6. Bối cảnh", text: envParts, colorClass: "border-teal-500/40 bg-teal-500/10 text-teal-200" });
  }

  const camParts = [
    s.lighting,
    s.focalLength || s.aperture ? `shot on ${[s.focalLength, s.aperture].filter(Boolean).join(" at ")}` : "",
    s.filmStyle,
  ]
    .filter(Boolean)
    .join(", ");
  if (camParts) {
    segments.push({ key: "cam", label: "7. Ánh sáng & Lens", text: camParts, colorClass: "border-rose-500/40 bg-rose-500/10 text-rose-200" });
  }

  return segments;
}

export function buildImageNegativePrompt(s: ImagePromptState): string {
  if (!s.useNegative) return "";
  return [...s.negativeAnatomy, ...s.negativeQuality, ...s.negativeFraming, s.negativeCustom.trim()]
    .filter(Boolean)
    .join(", ");
}

export function buildVideoPromptSegments(s: VideoPromptState): PromptSegment[] {
  const segments: PromptSegment[] = [];
  const t1 = "0-2s";
  const t2 = s.duration === "8s" ? "2-5s" : "2-4s";
  const t3 = s.duration === "8s" ? "5-8s" : "4-5s";

  if (s.mode === "t2v" && s.sceneAnchor.trim()) {
    segments.push({
      key: "anchor",
      label: "0. Cảnh & Nhân vật",
      text: s.sceneAnchor.trim(),
      colorClass: "border-acc/40 bg-acc/10 text-acc2",
    });
  }

  const b1 = [s.beat1Action, s.beat1Custom.trim()].filter(Boolean).join(", ");
  if (b1) {
    segments.push({
      key: "b1",
      label: `1. ${t1} (Mở đầu)`,
      text: `${t1}: ${b1}.`,
      colorClass: "border-sky-500/40 bg-sky-500/10 text-sky-200",
    });
  }

  const b2 = [s.beat2Pacing, s.beat2Action, s.beat2Custom.trim()].filter(Boolean).join(" ");
  if (b2) {
    segments.push({
      key: "b2",
      label: `2. ${t2} (Hành động chính)`,
      text: `${t2}: She ${b2}.`,
      colorClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
    });
  }

  const b3 = [s.beat3Action, s.beat3Custom.trim()].filter(Boolean).join(", ");
  if (b3) {
    segments.push({
      key: "b3",
      label: `3. ${t3} (Kết nhịp)`,
      text: `${t3}: She ${b3}.`,
      colorClass: "border-violet-500/40 bg-violet-500/10 text-violet-200",
    });
  }

  if (s.cameraMotion) {
    segments.push({
      key: "cam",
      label: "4. Camera",
      text: `Camera: ${s.cameraMotion}.`,
      colorClass: "border-rose-500/40 bg-rose-500/10 text-rose-200",
    });
  }

  const physParts = [...s.physics, s.consistencyLock].filter(Boolean).join(", ");
  if (physParts) {
    segments.push({
      key: "physics",
      label: "5. Vật lý & Ổn định",
      text: `Physics: ${physParts}.`,
      colorClass: "border-teal-500/40 bg-teal-500/10 text-teal-200",
    });
  }

  return segments;
}

export function buildVideoNegativePrompt(s: VideoPromptState): string {
  if (!s.useNegative) return "";
  return [...s.negativeTemporal, ...s.negativeAnatomy, s.negativeCustom.trim()]
    .filter(Boolean)
    .join(", ");
}
