---
name: vanmenh
description: Deterministic Vietnamese Zi Wei Dou Shu (3 isolated schools), BaZi Four Pillars, Western & Vedic Jyotish astrology, 4-mode Hợp Bàn synastry, I Ching Lục Hào, 11-intent Qi Men Dun Jia, and Trạch Nhật electional dates powered by the hosted Vận Mệnh Remote MCP server (17 read-only tools, NASA JPL DE440s 1900–2100).
---

# Vận Mệnh — Deterministic Astrology & Zi Wei Dou Shu Workflow

Use the bundled `vanmenh` Remote MCP server (`https://vanmenh-tuvi.vercel.app/api/mcp`) for every astronomical, calendar, star-placement, BaZi, I Ching, Qi Men, and transit calculation. Never compute lunar dates, solar terms, planetary longitudes, or Zi Wei star placements mentally.

## Core Workflows

### 1. Zi Wei Dou Shu & BaZi Full Consultation
1. **Resolve birthplace & historical timezone** when location is ambiguous or pre-1975 Vietnam: call `resolve_vietnam_location` (handles 63 <-> 34 province merges and pre-1975 17.006°N UTC+7/UTC+8 split).
2. **Cast deterministic chart:** call `cast_ziwei_bazi_chart` with `school` strictly set to the user's requested school (`"nam-phai"`, `"toan-thu"`, or `"bac-phai-phi-tinh"`), `targetYear` (`1900..2100`), and `hourCertaintyMode` (`"EXACT_TIME"`, `"TIME_WINDOW"`, or `"UNKNOWN"`).
3. **Drill down without guessing:**
   - Call `inspect_ziwei_detail` for full minor stars, all 10 Đại Hạn cycles, Bắc Phái Phi Tinh flights, or 3-school comparison.
   - Call `get_grounded_reading` (pass `compact: false` when requesting 3 or more topics) for un-truncated classical Vietnamese `explanationVi` readings backed by `vanmenh://excerpts/{id}` and `vanmenh://rules/{id}`.
   - Call `sweep_years` (up to 12 years per call) for multi-year Đại Hạn / Lưu Niên comparisons (e.g. 2026 vs 2027 Đinh Mùi).
   - Call `ask_ziwei_master` for focused single-question deterministic synthesis.
4. **Unknown birth hour (`hourCertaintyMode: "UNKNOWN"`):**
   - Preserve the 3 date pillars honestly; NEVER fabricate 12 Zi Wei palaces or a birth hour.
   - Offer stateless Bayesian rectification via `rectify_birth_hour`.

### 2. Synastry, I Ching, Qi Men & Electional Dates
- **4-Mode Hợp Bàn Synastry:** call `analyze_hop_ban_synastry` with `mode` in `["HON_NHAN", "HOP_TAC", "CHA_ME_CON_CAI", "BAN_BE_DONG_NGHIEP"]`.
- **I Ching (Lục Hào / Mai Hoa):** call `cast_liuyao_iching`.
- **Chai Bu Qi Men Dun Jia (11 intents):** call `cast_qimen_chart` (note: `suc-khoe` is cultural wellness framing only, never medical diagnosis).
- **Electional Dates (Trạch Nhật):** call `find_auspicious_dates` (up to 93 days).
- **Vietnam Lunar/Solar Conversion:** call `convert_vietnam_calendar`.

### 3. Western & Vedic (Jyotish) Astrology
- **Natal chart:** `cast_western_natal` (19 bodies, 9 house systems, Hellenistic dignities & 4 Lots).
- **Transits, Synastry & Profections:** `compute_transits`, `compute_synastry`, `compute_profections`.
- **Vedic / Jyotish:** `cast_vedic_chart` (sidereal ayanamsas & Vimshottari Dasha).

## Output Discipline
- Cite exact stars, brightness (miếu/vượng/đắc/bình/hãm), Tứ Hóa, Tuần/Triệt, and returned SHA-256 digests.
- Use classical 2-axis qualitative assessment (Thế Lực × Động Lực) — never invent `/100` numeric scores.
- Never diagnose medical conditions, prescribe medication, predict exact death/gambling numbers, or mix rules across the 3 Zi Wei schools.
