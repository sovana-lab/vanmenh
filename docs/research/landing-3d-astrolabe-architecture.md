# Kiến trúc 3D Hồn Thiên Nghi cho Landing Page (Lazy WebGL / Three.js + Scroll/Pointer + Mobile/A03s Safety)

> **Trạng thái:** Đặc tả kiến trúc Wave 1 (sẵn sàng triển khai).  
> **Phạm vi:** Landing Page (`apps/web/src/components/studio/LandingPage.tsx`), tuân thủ tuyệt đối [DESIGN.md](../../DESIGN.md) v2.2 (WCAG AA `>= 4.5:1`, không `backdrop-filter` trên mobile Helio P35, vùng chạm `>= 44×44px`, chống nhân bản CTA).

---

## 1. Bundle Budget & Tree-Shaking Strategy

### 1.1 Đường cơ sở hiện tại (đã xác minh từ `dist/` & `vite.config.ts`)
- Entry chunk hiện tại: **`apps/web/dist/assets/index-C6oe76Fz.js` = `102.59 KB`** (dư **`177.41 KB`** so với trần **`280 KB`**).
- `apps/web/vite.config.ts`: `target: 'es2022'`, `sourcemap: false`, `modulePreload: { polyfill: false }`, `chunkSizeWarningLimit: 750`.
- `apps/web/dist/index.html`: chỉ `<link rel="modulepreload">` các vendor critical (`react-vendor`, `radix-vendor`, `lucide-vendor`, `sacredAudio`, `TienSinhCompanion`, ...). **Chưa** có `three` trong `apps/web/package.json` (cần thêm `three` + `@types/three` devDep).
- **Ràng buộc bảo mật build ([scripts/generate-seo-assets.mjs](../../../scripts/generate-seo-assets.mjs) dòng 41–43):** `FORBIDDEN_DIST_IDENTIFIERS` **cấm** `@react-three/fiber`, `@react-three/drei`, và `sacred-sanctuary-webgl` trong `dist/`. Vì vậy kiến trúc này **bắt buộc dùng Three.js thuần (`three`)**, tuyệt đối không dùng R3F/drei, và đặt tên chunk/file theo `three-vendor` / `HonThienNghi3DCanvas`.

### 1.2 Cấu hình `manualChunks` & Dynamic Import
Trong [apps/web/vite.config.ts](../../apps/web/vite.config.ts), thêm nhánh **trước** catch-all `react`:
```ts
if (norm.includes('/node_modules/three/')) {
  return 'three-vendor';
}
```
Tách 2 lớp để giữ critical path sạch 100%:
1. `HonThienNghiStage.tsx` (nhẹ, nằm trong Landing chunk): chạy `detectSacredQualityProfile()`, render `HonThienNghiFallback2D` ngay lập tức (zero CLS, đảm bảo LCP cho `/brand/hero-sanctuary-v5.webp`), và chỉ mount chunk 3D sau first paint (`requestIdleCallback` với timeout `1200ms`, fallback `setTimeout(..., 120)`) **chỉ khi** `profile.tier !== 'fallback-2d'`.
2. `LazyHonThienNghi3D.tsx`: dùng `lazyWithRetry(() => import('./HonThienNghi3DCanvas'), 1)` từ [lazyWithRetry.ts](../../apps/web/src/lib/lazyWithRetry.ts), bọc trong `<ChunkErrorBoundary>` + `<Suspense fallback={<HonThienNghiFallback2D />}>`. Nếu tải chunk lỗi, rơi êm về bản 2D (không crash trang).

### 1.3 Dự toán kích thước `three-vendor` (Raw vs Gzip)
> **Lưu ý tree-shaking:** Trong `three`, `WebGLRenderer` kéo theo phần lớn shader chunks & core math, nên per-class import chỉ tiết kiệm phần nhỏ (`~5–15%`) so với full module. **Code-splitting qua dynamic `import()` mới là đòn bẩy quyết định** (đưa 100% chi phí ra khỏi initial path).

| Thành phần `three` sử dụng | Vai trò | Ảnh hưởng ước tính |
|---|---|---|
| `WebGLRenderer` (+ internal GLSL chunks/math) | Backend render WebGL2/WebGL1 | ~340–460 KB raw (~95–125 KB gzip) — phần lớn nhất |
| `Scene`, `PerspectiveCamera`, `Group`, `Mesh` | Đồ thị cảnh & trục gimbal | ~18–30 KB raw (~5–8 KB gzip) |
| `TorusGeometry`, `RingGeometry`, `CircleGeometry`, `SphereGeometry`, `BufferGeometry` | 3 vòng hỗn thiên, đĩa ấn, quỹ đạo sao | ~12–20 KB raw (~3–5 KB gzip) |
| `Points`, `PointsMaterial`, `MeshStandardMaterial`, `MeshBasicMaterial` | Kim sa & vật liệu đồng/vàng | ~10–18 KB raw (~3–5 KB gzip) |
| `CanvasTexture`, `PointLight`, `AmbientLight`, `DirectionalLight` | Vòng 12 Địa Chi, ấn triện, đèn | ~10–16 KB raw (~3–4 KB gzip) |
| **Tổng chunk lazy `three-vendor`** | **Tách riêng, không preload** | **~480–680 KB raw / ~125–180 KB gzip** (`< 750 KB` warning limit) |
| **Tác động lên `index-*.js` ban đầu** | **Wrapper + `HonThienNghiFallback2D`** | **`+2–4 KB` raw** (`index-*.js` vẫn `~106 KB`, `< 280 KB` rất xa) |

### 1.4 Cổng kiểm chứng zero-leak sau `vite build`
- `apps/web/dist/index.html` **không** chứa `three-vendor` hoặc `HonThienNghi3DCanvas` trong bất kỳ thẻ `<link rel="modulepreload">` hay `<script>`.
- Quét `apps/web/dist/assets/index-*.js` **không** chứa chuỗi `WebGLRenderer`, `TorusGeometry`, `CanvasTexture`.
- Chạy `node scripts/generate-seo-assets.mjs` exit `0` (xác nhận không rò rỉ identifier cấm).
- Chunk `three-vendor-*.js` chỉ phát sinh network request sau idle khi `tier !== 'fallback-2d'`.

---

## 2. Procedural 3D Hồn Thiên Nghi Scene Blueprint

100% hình học & texture sinh bằng code (zero `.glb`, zero `.hdr`, zero mạng ngoài — an toàn offline/CSP/Vercel preview).

### 2.1 Cấu trúc phân cấp Scene Graph
```text
HonThienNghiRoot (Group — nhận scroll tilt & pointer parallax)
├── OuterMeridianRing      (TorusGeometry R=2.35, tube=0.028) — trục kinh tuyến ngoài, quay chậm Z
├── EclipticArmillaryRing  (Group nghiêng cố định 23.44° hoàng đạo)
│   ├── BrassRim           (TorusGeometry R=1.98, tube=0.036)
│   └── CardinalStuds      (4–8 SphereGeometry nhỏ đính ốc đồng ở Tý/Ngọ/Mão/Dậu)
├── EquatorialInnerRing    (TorusGeometry R=1.58, tube=0.024) — quay lệch pha X/Y
├── BranchGlyphRing        (RingGeometry inner=1.22, outer=1.52) — CanvasTexture 12 Địa Chi
├── CoreSanctuaryGroup
│   ├── CinnabarSealDisc   (CircleGeometry r=0.52) — CanvasTexture ấn "修" / "命"
│   ├── CoreHaloSprite     (CircleGeometry r=0.92, radial gradient alpha, depthWrite: false)
│   └── InnerAxisRod       (CylinderGeometry siêu mảnh hoặc Ring r=0.62 viền vàng)
└── OrbitalGoldDust        (BufferGeometry + Points + soft-dot CanvasTexture, phân bố vành R=1.8..3.4)
```

### 2.2 Vòng 12 Địa Chi (`CanvasTexture`) & Ấn Chu Sa
- Lấy mảng `BRANCHES_VI` (`Tý..Hợi`) trực tiếp từ [constants.ts](../../apps/web/src/lib/constants.ts) — không hardcode lặp lại.
- Vẽ trên offscreen `<canvas>` **vuông** (`1024×1024` ở `ultra`/`balanced`, `512×512` ở `mobile-lite`) thành dải tròn chia 12 cung `30°`, có vạch khắc đồng mảnh + chữ `Be Vietnam Pro` / `Newsreader` (đợi `document.fonts?.ready` rồi vẽ lại một lần để không bị fallback font).
- Cấu hình texture: `colorSpace = SRGBColorSpace`, `generateMipmaps = true`, `minFilter = LinearMipmapLinearFilter`, `anisotropy = tier === 'mobile-lite' ? 1 : Math.min(4, maxAniso)`.
- Ấn trung tâm dùng `<canvas>` `256×256` (`修` hoặc `命`) viền triện vuông, nền bán trong suốt hoặc sơn chu sa đúng token.
- Không dùng `PMREMGenerator` hay post-processing (`EffectComposer`/`UnrealBloomPass`) — giữ GPU nhẹ tuyệt đối; hiệu ứng hào quang tạo bằng `CoreHaloSprite` radial gradient 1 draw call.

### 2.3 Bảng ánh sáng & vật liệu Dual-Theme (`son-mai` ↔ `hoang-giay`)
Đọc theme qua `document.documentElement.getAttribute('data-scroll-theme') || getAttribute('data-theme')`, đồng bộ realtime bằng `MutationObserver` trên `attributes: ['data-theme', 'data-scroll-theme']` (khớp [app.css](../../apps/web/src/styles/app.css) dòng 87–296 và [tokens.ts](../../apps/web/src/styles/tokens.ts)).

| Thuộc tính | `son-mai` (Mặc định — Sơn Mài Đêm) | `hoang-giay` (Opt-in — Sắc Phong Hoàng Giấy) |
|---|---|---|
| Nền canvas (`alpha: true`) | Trong suốt trên nền `#120E0B` | Trong suốt trên nền `#EFE4CE` |
| Vòng đồng/vàng (`MeshStandardMaterial`) | `#D8B365`, `metalness: 0.86`, `roughness: 0.28`, emissive `#3A2408` (`0.22`) | `#704500`–`#8C621F`, `metalness: 0.62`, `roughness: 0.38`, emissive `#2A1904` (`0.06`) |
| Nét mực 12 Địa Chi (`CanvasTexture`) | `#F0CF85` trên nền vành `#1A1410` (viền `#D8B365/55%`) | `#4A3418` / `#5B4A37` trên nền vành `#F7EFE0` (viền `#8C621F/55%`) |
| Ấn trung tâm (Cinnabar Seal) | `#C83219` / chữ `#FFFBF4`, halo `#E89F42` (`AdditiveBlending`) | `#A82616` / chữ `#FFFBF4`, halo `#8C621F` (`NormalBlending`, opacity thấp `0.28`) |
| Hạt bụi vàng (`PointsMaterial`) | `#F0CF85`, opacity `0.62`, `AdditiveBlending` | `#704500`, opacity `0.38`, `NormalBlending` |
| `AmbientLight` | `#F5E3C3`, intensity `0.55` | `#FBF5E9`, intensity `0.95` |
| Key Light (`DirectionalLight` / `PointLight`) | Warm amber `#E89F42`, intensity `2.2` (`PointLight` chỉ bật ở `ultra`) | Soft daylight `#FFF5E1`, intensity `1.8` (tránh cháy sáng) |
| Rim Light (`DirectionalLight`) | Moonlit `#7D92AB`, intensity `0.65` | Warm paper bounce `#D4C2A3`, intensity `0.55` |

---

## 3. Smooth Motion, Scroll Choreography & Pointer Parallax

- **Clamped `dt` & Exponential Damping (độc lập tần số quét 60/120 Hz):**
  ```ts
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const k = 1 - Math.exp(-5.5 * dt); // êm ở cả 60Hz lẫn ProMotion 120Hz
  state.pointerX += (target.pointerX - state.pointerX) * k;
  state.pointerY += (target.pointerY - state.pointerY) * k;
  state.scrollP  += (target.scrollP  - state.scrollP)  * (1 - Math.exp(-4.0 * dt));
  ```
- **Pointer Parallax:** Map tọa độ chuẩn hóa `[-1, 1]` → góc nghiêng **`±0.18 rad`** (`~±10.3°`) trên `rotation.y` / `rotation.x` của `HonThienNghiRoot`. Chỉ gắn `pointermove` (`{ passive: true }`) khi `matchMedia('(pointer: fine)').matches`.
- **Quay tự nhiên (harmonious drift):** `OuterMeridianRing` `+0.06 rad/s`, `EclipticArmillaryRing` `-0.09 rad/s`, `EquatorialInnerRing` `+0.13 rad/s`, `BranchGlyphRing` `-0.04 rad/s`, `OrbitalGoldDust` `+0.025 rad/s` (nhịp thiền định, không gây chóng mặt).
- **Scroll Choreography (zero layout thrash):** Cache `scrollHeight` / offset các section trong `ResizeObserver`; listener `scroll` (`{ passive: true }`) chỉ tính 1 số thực `target.scrollP ∈ [0, 1]` ghi vào mutable ref (tuyệt đối không `setState`, không gọi `getBoundingClientRect()` trong `rAF`).
  - Tham chiếu thứ tự section thực tế trong [LandingPage.tsx](../../apps/web/src/components/studio/LandingPage.tsx) (kèm khe mở rộng nếu bổ sung band 3 Phái):
    - `0.00–0.25` (**Hero** `vm-sanctuary-hero`): trục đứng trang nghiêm, `scale = 1.0`, nghiêng hoàng đạo `23.44°`.
    - `0.25–0.50` (**3 Steps** `landing-onboarding-story` / nếu có *3 Schools*): nghiêng `X +0.28 rad`, xoay nhẹ vòng Địa Chi `Y +0.6 rad`.
    - `0.50–0.78` (**Preview** `landing-preview-section`): mở góc phẳng hơn (`X +0.46 rad`) phơi rõ mặt vành 12 cung hài hòa với sa bàn 4×4.
    - `0.78–1.00` (**Tools** `landing-tools-section`): thu sâu nhẹ (`camera.z +0.45`), giảm opacity halo nhẹ.
- **Layering & a11y:** Canvas đặt `position: absolute; inset: 0; pointer-events: none;` với `aria-hidden="true"`, không chặn CTA trong `vm-entry-portal` hay ảnh `/brand/hero-sanctuary-v5.webp`.

---

## 4. Tiered Hardware Governance (`detectSacredQualityProfile()`)

Tái sử dụng trực tiếp [qualityGovernor.ts](../../apps/web/src/lib/qualityGovernor.ts) — giữ nguyên API `detectSacredQualityProfile(prefersReducedMotion)` và `updateSanctuaryDiag({ qualityTier })`.

| Thông số | `ultra` (Desktop GPU) | `balanced` (Tablet / iPhone Retina / Laptop 4-core / SW renderer) | `mobile-lite` (Galaxy A03s Helio P35 / PowerVR GE8320 / `<=4GB` touch) | `fallback-2d` (No WebGL / jsdom / `webdriver` / Reduced Motion) |
|---|---|---|---|---|
| DPR (`renderer.setPixelRatio`) | `min(dpr, 2)` | `min(dpr, isSw ? 1.25 : 2)` | **`1.0`** | CSS/SVG thuần |
| `enableAntialias` | `true` | `!isSoftwareRenderer` (`true` trên iPhone!) | `false` | — |
| `TorusGeometry` `(radial, tubular)` | `(20, 96)` | `(14, 64)` | `(8, 40)` | 3 vòng SVG/CSS border |
| `RingGeometry` / `CircleGeometry` seg | `72` / `64` | `48` / `48` | `32` / `24` | — |
| `CanvasTexture` 12 Địa Chi | `1024×1024`, `aniso 4` | `1024×1024`, `aniso 4` | `512×512`, `aniso 1` | Text/tick SVG |
| `goldDustCount` (từ `qualityGovernor.ts`) | `2200` | `180–280` (`140` nếu SW) | `100` | `0` |
| `enableDynamicPointLight` | `true` (PointLight amber ấm) | `false` (chỉ Ambient + Directional) | `false` (chỉ Ambient + 1 Directional) | — |
| FPS cap (throttle trong `rAF`) | `60` | `60` (`30` nếu SW) | **`30`** (chống nóng & hao pin P35) | CSS `@keyframes` tắt khi reduced-motion |
| `preserveDrawingBuffer` / Shadows | `false` / `false` | `false` / `false` | `false` / `false` | — |

> **Bất biến iPhone Retina (bắt buộc giữ nguyên):** Ở [qualityGovernor.ts](../../apps/web/src/lib/qualityGovernor.ts) dòng 103–128, iOS Safari **không** expose `navigator.deviceMemory` (fallback về `8`) và iPhone hiện đại báo `UNMASKED_RENDERER_WEBGL = "Apple GPU"` (không khớp regex `/powervr|mali-t|mali-g5|adreno\s*(5|6[01])/`). Do đó iPhone Retina rơi vào `balanced` (`dpr: [1, 2]`, `enableAntialias: true`). **Cấm** đưa điều kiện `/iphone|ipad/i` hoặc `innerWidth < 768` đơn thuần vào `mobile-lite` kẻo làm mờ nhòe Retina!

- **`HonThienNghiFallback2D` spec:** 3 vòng tròn đồng tâm SVG/CSS (`border-radius: 50%`, viền `--astral-gold-border` / `--astral-gold`), `transform: rotate3d(...)` tĩnh hoặc quay rất chậm (`48s–72s linear infinite`), ấn `修` giữa tâm. Dưới `@media (prefers-reduced-motion: reduce)` dừng toàn bộ `animation: none`.

---

## 5. Lifecycle, Power & Zero-Leak Cleanup

1. **Offscreen pause (`IntersectionObserver`):** Gắn trên container của stage (`threshold: 0.01`). Khi `!entry.isIntersecting`, dừng `rAF` và gọi `setSanctuarySuspendReason('offscreen', true)` từ [stageAnchor.ts](../../apps/web/src/lib/stageAnchor.ts); khi quay lại thì mở lại và reset `lastTime = 0`.
2. **Background tab pause (`visibilitychange`):** Khi `document.hidden`, dừng `rAF` ngay; khi visible trở lại, chỉ resume nếu còn trong viewport.
3. **Live reduced-motion toggle:** Lắng nghe `matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ...)`. Nếu bật reduced motion, hủy WebGL và chuyển sang `fallback-2d`.
4. **Context loss graceful fallback:** Lắng nghe `webglcontextlost` trên `renderer.domElement`: gọi `event.preventDefault()`, cập nhật `updateSanctuaryDiag({ contextLossCount: prev + 1 })`, hủy `rAF`, set state React `forceFallback2D = true` để hiện `HonThienNghiFallback2D` mà không ném lỗi hay để màn đen.
5. **ResizeObserver:** Gọi `renderer.setSize(width, height, false)` + cập nhật `camera.aspect` & `camera.updateProjectionMatrix()` (tham số `false` để CSS nắm layout, tránh inline style thrash).
6. **Zero-Leak Disposal Checklist (khi unmount):**
   - `cancelAnimationFrame(rafId)`
   - `intersectionObserver.disconnect()`, `resizeObserver.disconnect()`, `themeObserver.disconnect()`
   - Gỡ listeners `scroll`, `pointermove`, `visibilitychange`, `webglcontextlost`, `mql.change`
   - Duyệt `scene.traverse(...)`: gọi `.dispose()` trên mọi `geometry`, `material` (hỗ trợ cả mảng material), và mọi `map`/`alphaMap`/`emissiveMap` (`CanvasTexture`)
   - `scene.clear()`, `renderer.dispose()`, gỡ `renderer.domElement` khỏi container.
   - **React 18 StrictMode note:** Không gọi `WEBGL_lose_context` trong cleanup dev double-mount trừ khi unmount thật sự (tránh trình duyệt chạm giới hạn context).

---

## 6. `Tilt3DCard` Spec (GPU-Composited CSS 3D)

Wrapper nhẹ, không phụ thuộc thư viện, dùng cho thẻ bổ trợ (`vm-sanctuary-tool-card`), 2 cột chứng cứ trong `landing-preview-section`, hoặc khung minh họa ( **không** bọc form nhập liệu hay lưới 12 cung tương tác cần độ chính xác chạm).

- **Props contract:** `{ children: ReactNode; className?: string; maxTiltDeg?: number /* default 5.5 */; sheen?: boolean /* default true */ }`.
- **Cơ chế zero-rerender:** `onPointerMove` (throttle bằng 1 `rAF` ref) ghi trực tiếp CSS custom properties lên wrapper DOM:
  - `--tilt-rx` (`[-maxTiltDeg, +maxTiltDeg]deg`), `--tilt-ry` (`[-maxTiltDeg, +maxTiltDeg]deg`)
  - `--sheen-x`, `--sheen-y` (`0%..100%`), `--sheen-o` (`1` khi hover, `0` khi rời)
- **CSS cốt lõi:**
  ```css
  .vm-tilt-card {
    position: relative;
    transform: perspective(900px) rotateX(var(--tilt-rx, 0deg)) rotateY(var(--tilt-ry, 0deg)) translateZ(0);
    transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .vm-tilt-card[data-tilting='true'] { transition: none; }
  .vm-tilt-card::after {
    content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    opacity: var(--sheen-o, 0); transition: opacity 220ms ease;
    background: radial-gradient(280px circle at var(--sheen-x, 50%) var(--sheen-y, 50%),
      var(--tilt-sheen-color, rgba(240, 207, 133, 0.14)), transparent 70%);
  }
  [data-scroll-theme='hoang-giay'] .vm-tilt-card { --tilt-sheen-color: rgba(140, 98, 31, 0.08); }
  ```
- **Điều kiện tắt sạch (cả JS lẫn CSS):**
  - `@media (pointer: coarse), (hover: none), (prefers-reduced-motion: reduce)`: ép `transform: none` và ẩn `::after`.
  - Trong JS: nếu `!matchMedia('(pointer: fine) and (hover: hover)').matches || prefersReducedMotion`, không gắn pointer listener (`zero overhead` trên Galaxy A03s & iPhone).
- **Kỷ luật hiệu năng & a11y:** Không dùng `backdrop-filter`; giữ `focus-within` phẳng (`transform: none`) để viền focus bàn phím sắc nét và không lệch tọa độ.
