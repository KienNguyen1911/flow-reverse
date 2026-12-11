---
name: Coordinate Sheet (Lookbook Board)
description: Sinh prompt dựng **coordinate sheet** — một ảnh bộ phối dọc 2:3 trên nền trơn, có ghost-mannequin, callout đánh số, 3 ô DETAIL và palette 5 màu. Đây là deliverable (ảnh bìa, gallery, social), KHÔNG phải ảnh plate: không đem rembg, không làm first frame video. Skill chỉ có đúng một đường ra này; ảnh plate flat-lay không còn thuộc phạm vi.
---

# Coordinate Sheet Prompter — Bảng phối đồ có typography

Mục đích: biến 1–3 ảnh **lifestyle có người mẫu** (ảnh Shopee) thành **một** ảnh bộ phối hoàn chỉnh,
có chữ, dùng làm bìa / gallery / social.

```text
ảnh Shopee lifestyle ──▶ [skill này] ──▶ coordinate_sheet.png
```

Ảnh ra là **deliverable cuối**, không phải nguyên liệu cho bước sau:

| Câu hỏi | Trả lời |
| :--- | :--- |
| Có chữ trong pixel? | **Bắt buộc** — callout `01`…`0N`, `DETAIL`, `COLOR PALETTE` (**KHÔNG** có header title hay `NO.` ở đầu trang để tối ưu diện tích cho trang phục) |
| Qua `rembg` / `scripts/cutout_items.py`? | **Không bao giờ** — mask sẽ ăn cả chữ |
| Làm first frame video? | **Không** — chữ dính pixel, không sửa/localize được |

---

## 0. Vì sao dựng sheet thay vì cắt món từ ảnh lifestyle

Model tách nền phổ biến (`u2net_human_seg`) được huấn luyện cho **người**: chạy trên ảnh lifestyle
nó giữ nguyên cả người mẫu. Kể cả `u2net_cloth_seg` (chuyên tách quần áo) cũng chỉ ra *chiếc áo đang
mặc* — méo theo tư thế, thủng ở chỗ hở da, rác dưới gấu.

Sheet không cần tách gì: model **dựng lại** cả bộ trên nền trơn rồi tự đặt chữ lên. Vì vậy bước
matting không những không cần mà còn **phá** sheet — rembg coi chữ là một phần chủ thể và cắt mất.

---

## 1. Input

- 1–3 ảnh lifestyle của **đúng bộ đồ đó** (ảnh sản phẩm thật của người bán).
- Ảnh phải thấy **cả bộ** — áo, quần, túi, giày — vì sheet không có chỗ cho món suy đoán.
- **Không dùng header title hay số hiệu (`NO.`) ở đầu ảnh** — toàn bộ phần không gian phía trên được giải phóng để hiển thị các món đồ lớn hơn và đúng tỷ lệ thật.

Ảnh reference phải cho thấy **hình dáng thật và chất liệu vải**. Ảnh bị che khuất phần lớn (áo ngoài
che gần hết áo trong) sẽ làm sheet thiếu món — khi đó yêu cầu thêm ảnh, đừng đoán.

---

## 2. Nguyên tắc

### 2.1 Bố cục bắt buộc

Khung dọc 2:3 (1:2 nếu cần nhiều khoảng trắng), lề 6–8% mỗi cạnh, **không có header chữ ở phía trên**, không cắt món nào:

| Vùng | Nội dung |
| :-- | :-- |
| Vùng trên cùng | **Để trống hoàn toàn** (không title, không `NO. <số>`), nhường toàn bộ chiều cao khung cho trang phục |
| Vùng chính (Hero items) | Áo (`<TOP GARMENT>`) và Quần/Váy (`<BOTTOM GARMENT>`) được **tách biệt hoàn toàn** với khoảng trắng nền rõ rệt ở giữa (xếp dọc cách nhau một khoảng trắng rõ ràng, hoặc xếp lệch cột/song song nếu áo dáng dài như tunic/áo dài để không món nào bị thu ngắn hay đè lên nhau); giày đặt gọn bên dưới |
| Phải ngang hông | Túi treo nghiêng 3/4, quai vòng lên, không đè lên đồ |
| Cột phải, nửa dưới | 3 ô `DETAIL` vuông, viền hairline, là **zoom của chính món đã vẽ** |
| Dưới trái | 5 swatch tròn, sáng → tối, swatch trắng có viền, caption `COLOR PALETTE` |

### 2.2 Luật nội dung & Bảo toàn tỷ lệ trang phục

- **Bảo toàn tỷ lệ thật của từng món (True Garment Proportions Lock):** Mỗi món đồ trên sheet **bắt buộc giữ đúng tỷ lệ hình học nguyên bản** (tỷ lệ dài : rộng, độ dài tà áo, độ rộng ống quần, độ xòe chữ A, độ phồng tay áo) như trong ảnh gốc. Tuyệt đối không co ngắn áo dài/tunic thành áo ngắn, không bóp quần ống rộng (palazzo/wide-leg) thành quần ống đứng để nhét vừa khung.
- **Tách biệt tuyệt đối giữa Áo và Quần/Váy (Strict Garment Separation):** Áo và quần phải là **hai vật thể tách rời hẳn nhau**, ngăn cách bởi khoảng nền trắng rõ ràng (hoặc đặt lệch trục nếu áo dáng dài). **Tuyệt đối không vẽ áo trùm/đè lên quần** như đang mặc trên cùng một thân người: phải nhìn thấy trọn vẹn 100% cạp quần (waistband), đũng quần (rise), phần hông và toàn bộ chiều dài ống quần, cũng như trọn vẹn toàn bộ gấu áo/tà áo.
- **Ghost mannequin, không phải flat-lay phẳng lì.** Quần áo giữ phom 3D như đang mặc (cổ dựng,
  tay áo có khối, ống quần có độ rủ) nhưng **không có thân**: không da, không tóc, không tay,
  không cổ chân. Đây là thứ giữ được silhouette mà flat-lay làm mất.
- **Không có Header Title hay `NO. 01` ở đầu trang.** Loại bỏ hoàn toàn tiêu đề lớn ở góc trên trái và số thứ tự ở góc trên phải để tối đa hóa diện tích hiển thị cho các item.
- **Callout đánh số theo thứ tự mặc**, không theo vị trí trên trang: 01 áo → 02 quần →
  03 phụ kiện → 04 giày. Số callout = số món, không thừa không thiếu.
- **Label tối đa 2 dòng, 2–4 từ, in hoa.** Nhét cả đoạn văn vào ảnh sẽ ra ký tự rác; model
  không có khả năng typeset.
- **Detail crop là zoom thật** của chính món trong ảnh (khoá cổ áo, hardware của túi, chỗ mài
  của denim) — không phải món mới, không có người trong ô crop.
- **Palette đúng 5 ô**, lấy từ reference, xếp sáng → tối. Swatch trắng **phải có viền**, nếu
  không nó biến mất trên nền trắng.
- **Không thêm món không có trong reference** (thắt lưng, dây chuyền, mũ, găng) — kể cả khi
  bố cục trông trống.

### 2.3 Bốn lỗi làm hỏng sheet

Phải chặn ngay trong prompt, đừng để model tự quyết:

1. **Áo đè lên quần hoặc tự ý co ngắn/bóp hẹp tỷ lệ đồ.** Khi tả `OUTFIT`, tuyệt đối **không** dùng các từ nối kiểu `"draped over"`, `"worn over"`, `"layered over"` giữa áo và quần — model sẽ vẽ áo trùm kín nửa trên của quần hoặc tự thu ngắn áo để chừa chỗ cho quần. Phải tả từng món độc lập và khoá rõ tỷ lệ dài/rộng thật trong `FIDELITY LOCKS`.
2. **Dán header chữ lớn ở đầu trang.** Tiêu đề kiểu `"DONNA COORDINATE"` và `"NO. 01"` chiếm mất 15–20% chiều cao khung, ép các món đồ bên dưới bị thu nhỏ.
3. **Dán negative của ảnh plate.** `no text`, `no collage`, `no grid`, `no multiple items` xoá
   đúng thứ sheet cần. Negative của sheet **phải bỏ 4 cụm đó**.
4. **Model "sửa" chi tiết lạ hoặc biến Detail crop thành món mới.** Keyhole hở, gấu xẻ ngược, cạp trễ, ống loe — model có xu hướng làm chúng bình thường lại. Khoá bằng khối `FIDELITY LOCKS` (§3.1), mỗi món 1–2 khoá, kèm khoá tỷ lệ dài/rộng.

---

## 3. Template prompt

### 3.1 Coordinate sheet

Điền theo thứ tự: **nhìn reference → đo tỷ lệ thật của từng món → tả từng món tách rời → khoá chi tiết & tỷ lệ**. Bốn khối bắt buộc:

- `OUTFIT` — 5 dòng: Overall / Upper body / Lower body / Sleeves and materials / Accessories.
  Mỗi dòng là quan sát độc lập, giữ đúng tỷ lệ dài/rộng thật: **không** viết áo mặc đè lên quần (`worn over` / `draped over`).
- `FIDELITY LOCKS` — 3–6 chi tiết dễ bị model sửa sai **kèm khoá tỷ lệ kích thước thật (true length-to-width ratio, hem flare, separation between top and bottom)**.
- `DO NOT ADD` — món không có trong reference, kể cả phụ kiện nhỏ, và không thêm header title / số hiệu ở đầu trang.
- `TYPE & LIGHT` — 2 typeface (chỉ dùng cho callout, `DETAIL` và `COLOR PALETTE`), 3 chất liệu đọc được, ánh sáng high-key.

Ba ô `DETAIL` phải chọn **ba chi tiết đặc trưng nhất**, không phải ba góc chụp. Palette 5 màu
lấy từ reference, đặt tên ngắn (`off-white`, `washed grey-blue`, `glossy black`…).

```text
Editorial fashion coordinate sheet, vertical 2:3 portrait, seamless pure white studio background. The outfit is presented as a deconstructed ghost-mannequin flat-lay where every garment is displayed as an isolated, fully visible standalone piece that holds the three-dimensional shape and exact proportions it has in the reference, while the body itself is completely absent — no skin, no face, no hair, no hands, no limbs, no feet anywhere in the frame. Every garment strictly preserves its true physical proportions, intrinsic length-to-width aspect ratio, silhouette volume and hem flare from the reference image without shrinking, cropping or distortion.

LAYOUT
- Top area: completely free of any header title, collection name or issue number, maximising the canvas area so the garments start near the upper margin at full generous scale.
- Main garment display, strictly separated with clear visible pure white background between pieces so no garment overlaps or hides another: <TOP GARMENT> displayed in full from neckline to bottom hem, and <BOTTOM GARMENT> displayed as a completely separate piece with a clean white gap (or side-by-side offset if the top is a long tunic or dress) so 100% of the waistband, rise, hip cut and full leg length of <BOTTOM GARMENT> are unobstructed and clearly visible; <SHOES> placed neatly below the hems with a clean gap, toes angled slightly outward.
- Right of the waist: <ACCESSORY> hanging at a slight three-quarter angle, strap arcing upward, fully visible, not covering the garments.
- Callouts: exactly <N> hairline leader lines in light grey, each starting with a small dot on the garment and ending in a two-digit serif numeral with a slash — 01 /, 02 /, 03 /, 04 / — extend to 0N or drop the unused numbers so the count matches the pieces exactly. Each number is followed by a two-line uppercase sans-serif label in mid-grey: 01 <TOP LABEL>, 02 <BOTTOM LABEL>, 03 <ACCESSORY LABEL>, 04 <SHOES LABEL>. Numbers follow the order of dressing, not their position on the page.
- Right column, lower half: three stacked square detail crops with thin grey borders, each captioned "DETAIL" in small uppercase sans-serif above it: <DETAIL 1>, <DETAIL 2>, <DETAIL 3>. Each crop is a tight zoom of one of the pieces already shown — same fabric, same colour, same hardware — never a new item.
- Bottom left: five equal circles in a row, ordered light to dark — <SWATCH 1>, <SWATCH 2>, <SWATCH 3>, <SWATCH 4>, <SWATCH 5> — the lightest one drawn with a hairline outline so it stays visible on white; caption "COLOR PALETTE" in small uppercase sans-serif below.

OUTFIT
Overall: <DECONSTRUCTED SET OVERVIEW + TRUE PROPORTIONS + FABRIC + COLOUR ARRANGEMENT, ONE SENTENCE — DO NOT WRITE "WORN OVER" OR "DRAPED OVER">.
Upper body (standalone piece): <GARMENT, TRUE LENGTH-TO-WIDTH PROPORTION, FIT, NECKLINE, CLOSURE, HEM, ANY CUTOUT>.
Lower body (standalone piece, fully visible from waistband to hem): <GARMENT, WAISTBAND, RISE, WASH, POCKETS, FLY, TRUE LEG LENGTH AND HEM WIDTH>.
Sleeves and materials: <SLEEVE SHAPE + CUFFS + THE THREE FABRICS>.
Accessories: <BAG, HARDWARE, STUDS, SHOES>. No other accessory is present.

FIDELITY LOCKS — these must survive unchanged: keep the exact length-to-width ratio, silhouette flare and relative scale of every garment faithful to the reference; keep the top garment and bottom garment completely separated with visible white space between them so the waistband and upper half of the bottom garment are never covered by the top; <LOCK 1>; <LOCK 2>; <LOCK 3>; <LOCK 4>.
DO NOT ADD: top header title, issue number, <THINGS NOT PRESENT IN THE REFERENCE>.

TYPE & LIGHT
Two typefaces only: the fashion serif for callout numerals; a thin geometric sans-serif uppercase for every item label, detail caption and palette caption. No large header title or issue number at the top of the sheet. All type is black or mid-grey, never coloured, never outlined, never inside a card. Flat high-key softbox lighting, one soft contact shadow directly under each piece, no gradient on the background, no coloured cast. Materials must read true: <FABRIC 1>, <FABRIC 2>, <FABRIC 3>. Photorealistic e-commerce editorial, 8k, sharp edge to edge.

Negative: no person, no model, no mannequin body, no dress form, no torso, no neck, no face, no head, no hair, no hands, no arms, no legs, no skin, no feet, no hanger, no clothes rail, no street, no car, no interior, no props, no price tag, no top header title, no large headline text at top, no issue number header, no extra garments, no duplicated pieces, no overlapping garments, no top garment covering or hiding the trousers waistband, no compressed or shortened garment proportions, no cropped hero pieces, no warped lettering, no misspelled words, no gibberish text, no long paragraphs, no coloured typography, no drop-shadowed text.
```

### 3.2 Ví dụ đã điền — mức chi tiết kỳ vọng

Bộ Y2K: áo keyhole trắng + jean ống loe cạp trễ + túi đen stud + giày nhọn đen. Đây là **phần
`OUTFIT` + khoá**; layout giữ nguyên theo §3.1.

```text
OUTFIT
Overall: deconstructed coordinated set featuring a fitted white keyhole shirt and separate low-rise faded grey-blue wide-leg jeans presented with true garment proportions, paired with a black studded shoulder bag and black pointed-toe heels.
Upper body (standalone piece): crisp white fitted short-sleeve collared shirt with true cropped-to-hip length-to-width proportion, cap sleeves, a vertical teardrop keyhole cut open at the centre chest, small buttons closing the bust, and a hem that splits open at the bottom in an inverted V.
Lower body (standalone piece, fully visible from waistband to hem): low-rise wide-leg jeans in washed grey-blue denim displayed separately below a clean white gap, showing the full low-rise waistband, belt loops, fastened front button, closed zip fly, heavy fading across the thighs, and full-length wide flared hems.
Sleeves and materials: slightly puffed cap-length sleeves with fitted cuffs; crisp cotton poplin, faded vintage-wash denim, glossy black leather.
Accessories: black leather shoulder bag with patch pockets, metallic buckles and silver-tone studs; black pointed-toe heeled shoes below the hems. No necklace, belt, hat or gloves.

FIDELITY LOCKS: keep the exact length-to-width ratio and wide-leg flare of each garment faithful to the reference; keep the shirt and jeans completely separated by clean white space so the jeans waistband is 100% visible; keep the chest keyhole open and teardrop-shaped; keep the inverted-V split at the shirt hem; keep the waistband low-rise and the leg wide and flared; keep the bag's studs and buckles on the front panel.
DO NOT ADD: top header title, issue number, belt, necklace, hat, gloves, visible underwear, extra jewellery.
```

---

## 4. Output format

Trả về **chỉ một khối code** chứa prompt tiếng Anh:

````text
```text
<coordinate sheet prompt>
```
````

Không lời chào, không giải thích, không header dạng `[Prompt 1]`. Một bộ phối = một ảnh = một khối.

Ảnh đó là deliverable: **không** đưa vào `cutout_items`, **không** dùng làm first frame. Nếu sheet
xuất hiện trong video thì chữ đã nằm trong pixel — muốn sửa hoặc localize phải sinh lại ảnh.

---

## 5. Tiêu chí nghiệm thu

- [ ] **Không có header title hay `NO. <số>` ở đầu trang** — phần trên của sheet dành trọn không gian cho trang phục.
- [ ] **Áo và quần/váy tách biệt hoàn toàn**, có khoảng trắng nền rõ rệt ở giữa; áo không đè lên hay che khuất cạp quần.
- [ ] **Đúng tỷ lệ thật của từng món đồ** (độ dài tà áo, độ rộng ống quần, độ xòe gấu khớp 100% với ảnh gốc).
- [ ] Đủ **N callout**, số `01`…`0N` theo thứ tự mặc, mỗi số có label 2–4 từ in hoa.
- [ ] Hero items đủ món, không cắt, không món nào che silhouette món khác.
- [ ] Không người: không mặt, tóc, tay, cổ chân, không bóng người.
- [ ] 3 ô `DETAIL` là zoom của **chính** món đã vẽ — không món mới, không người trong ô.
- [ ] Đúng 5 swatch sáng → tối, swatch trắng có viền, caption `COLOR PALETTE`.
- [ ] Chữ đọc được, không gibberish. Sai chính tả → **sinh lại ảnh**, không retouch tay.
- [ ] `FIDELITY LOCKS` còn nguyên: tỷ lệ dài/rộng thật, khoảng tách rời áo–quần, khe hở ngực, gấu xẻ, cạp trễ, ống loe, hardware của túi.
- [ ] Nền trắng sạch, không gradient, không bóng đổ lạ.

Sheet trượt vì chữ → **giảm số label và độ dài label**, đừng thêm mô tả. Model không typeset được
đoạn văn, và càng nhiều chữ càng dễ ra ký tự rác.

