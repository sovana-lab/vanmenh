---
name: vanmenh-oracle
version: 2.0.1
description: Free, zero-hallucination Remote MCP v2 (Streamable HTTP 2025-06-18, 19 tools, 2 resource templates, 6 prompts) and deterministic Zi Wei Dou Shu (3 schools), BaZi Four Pillars, Western Astrology (JPL DE440s < 0.37″, 19 bodies, 9 house systems), Vedic Jyotish, 4-Mode Synastry (Hợp Bàn), I Ching Liu Yao, 11-intent Qi Men Dun Jia, and personalized Trạch Nhật oracle on unified sovana@0.9.0.
homepage: https://vanmenh-tuvi.vercel.app
mcp_endpoint: https://vanmenh-tuvi.vercel.app/api/mcp
mcp_discovery: https://vanmenh-tuvi.vercel.app/.well-known/mcp.json
openapi_spec: https://vanmenh-tuvi.vercel.app/openapi.json
mcp_protocol: "2025-06-18"
api_endpoint: https://vanmenh-tuvi.vercel.app/api/agent
west_endpoint: https://vanmenh-tuvi.vercel.app/api/west/natal
trach_nhat_endpoint: https://vanmenh-tuvi.vercel.app/api/trach-nhat
mcp_package: sovana-mcp
local_kernel_repo: https://github.com/sovana-lab/sovana
author: Nguyễn Thanh Thế (Sovana Lab)
auth: none
pricing: free
privacy: stateless_zero_retention
license: Apache-2.0
---

# Vận Mệnh × SOVANA — Remote MCP v2 (`2025-06-18`) & Deterministic Astrology Skill

LLMs hallucinate lunar calendars, solar terms (*Tiết Khí*), pre-1975 Vietnamese timezones, and 12-palace star placements. **Vận Mệnh** (`https://vanmenh-tuvi.vercel.app`) gives AI agents two cleanly separated, zero-hallucination integration tracks backed by deterministic **NASA JPL DE440s** astronomy (`73,414` days `1900-01-01..2100-12-31`), **Meeus True Solar Time**, **bi-temporal `63 ↔ 34` Vietnam GIS** (`696` legacy districts under `Nghị quyết 202/2025/QH15`), **pre-1975 RVN/DRV historical timezones**, and clean-room Zi Wei Dou Shu (`105+9` stars in *Nam Phái* & *Toàn Thư*; `104+9` in *Bắc Phái Phi Tinh*), *Bát Tự* (*Cùng Thông Bảo Giám* + `dungThanSynthesis`), *Chu Dịch* (*Tăng San Bốc Dịch*), 11-intent *Kỳ Môn Độn Giáp* (Chai Bu · Ký Khôn 2), 4-mode *Hợp Bàn*, *Trạch Nhật*, Western Astrology (`SVNEPH02_JPL_DE440S` < 0.37″), and Vedic / Jyotish:

1. **Track 1 (Recommended — Zero Install): Hosted Remote MCP (`https://vanmenh-tuvi.vercel.app/api/mcp`)** — Streamable HTTP `2025-06-18` (`sovana-vanmenh-mcp` v`2.0.1`), **19 tools**, **2 static zero-PII resource templates**, **6 canonical workflow prompts**, `outputSchema` + symmetric Markdown & `structuredContent`, zero login (`20` req/min anonymous; `120` req/min with optional `X-API-Key`).
2. **Track 2 (Offline — Unlimited Rate): Local Open-Source Kernel Stdio MCP (`github.com/sovana-lab/sovana` · `npx -y sovana-mcp`)** — zero-dependency local Node.js / native Rust binary exposing **16** offline calculation tools, multi-school `both`/`all` empirical forks, and opt-in local Destiny Memory (`manage_dossier` via `SOVANA_DOSSIER_DIR`).

### Clean Responsibility Separation: Hosted Vận Mệnh vs Local `sovana-lab/sovana`

| Dimension | Track 1: Hosted Remote MCP (`vanmenh-tuvi.vercel.app/api/mcp`) | Track 2: Local Open-Source Kernel (`github.com/sovana-lab/sovana`) |
|---|---|---|
| **Runtime & Transport** | Hosted Serverless Streamable HTTP (`2025-06-18`) — zero install | Local `stdio` via `npx -y sovana-mcp` or native Rust `crates/sovana-mcp` |
| **Exposed Tools** | **19 tools** (core calculation + curated Vietnamese grounded readings, 7-topic Q&A, 11-intent Qi Men, 4-mode Hợp Bàn) | **16 tools** (offline deterministic kernel + opt-in local `manage_dossier`) |
| **Resources & Prompts** | **2 static Zero-PII resource templates** (`vanmenh://excerpts/{id}`, `vanmenh://rules/{id}`) + **6 guided workflow prompts** | Bundled specialist skills (`skills/thay-*`) + polyglot TS/Python/Rust libraries |
| **Privacy & State** | Strictly stateless, zero server-side PII retention (`rectToken` HMAC <= 4 KB) | 100% local offline execution; opt-in local dossier storage (`SOVANA_DOSSIER_DIR`) |
| **Rate Limit** | `20` req/min anonymous · `120` req/min with optional `X-API-Key` | Unlimited local rate |

---

## Track 1: Hosted Remote MCP (`https://vanmenh-tuvi.vercel.app/api/mcp` · `2025-06-18`)

- **Server Identity:** `name: "sovana-vanmenh-mcp"`, `version: "2.0.1"`, `transport: "streamable-http"`
- **Protocol Negotiation:** `MCP-Protocol-Version: 2025-06-18`
- **Static Discovery & Specs:** `https://vanmenh-tuvi.vercel.app/.well-known/mcp.json` · `https://vanmenh-tuvi.vercel.app/openapi.json` · `https://vanmenh-tuvi.vercel.app/agents`
- **Uniform Tool Annotations:** Every tool declares `{ "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true, "openWorldHint": false }`.
- **Stateless Transport Rules (`2025-06-18`):**
  - `GET /api/mcp`: returns `200` JSON discovery for standard requests; returns `405 Method Not Allowed` when `Accept: text/event-stream` is requested (stateless server does not open SSE streams).
  - `HEAD /api/mcp`: returns `200` with protocol, CORS, and rate-limit headers and empty body (`Allow: POST, GET, HEAD, DELETE, OPTIONS`).
  - `POST /api/mcp`: JSON-RPC 2.0 (`24 KB` max body); JSON-RPC batch arrays `[...]` are rejected with `-32600` per `2025-06-18`.
  - Unified **`BirthInputV2`** flat input (`date`, optional `time` for unknown-hour 3-pillar preservation, `hourCertaintyMode: "EXACT_TIME" | "TIME_WINDOW" | "UNKNOWN"`, `gender`, `location`/`latitude`/`longitude`, `timeMode: "civil" | "true-solar"`, `activeSilo`, `targetYear`) with automatic backward compatibility for legacy `date/time`, `year/month/day`, and `birth.utcIso` shapes.

### 1-Click Remote MCP Client Configs

**Claude Code (`.mcp.json` or CLI):**

```bash
claude mcp add --transport http sovana https://vanmenh-tuvi.vercel.app/api/mcp
```

```json
{
  "mcpServers": {
    "sovana": {
      "type": "http",
      "url": "https://vanmenh-tuvi.vercel.app/api/mcp"
    }
  }
}
```

**Cursor (`.cursor/mcp.json`) / Antigravity:**

```json
{
  "mcpServers": {
    "sovana": {
      "url": "https://vanmenh-tuvi.vercel.app/api/mcp"
    }
  }
}
```

**VS Code (`.vscode/mcp.json`):**

```json
{
  "servers": {
    "sovana": {
      "type": "http",
      "url": "https://vanmenh-tuvi.vercel.app/api/mcp"
    }
  }
}
```

**Goose (`~/.config/goose/config.yaml`):**

```yaml
extensions:
  sovana:
    type: streamable_http
    uri: https://vanmenh-tuvi.vercel.app/api/mcp
    enabled: true
```

**Zed (`~/.config/zed/settings.json`):**

```json
{
  "context_servers": {
    "sovana": {
      "url": "https://vanmenh-tuvi.vercel.app/api/mcp"
    }
  }
}
```

**Cline (`cline_mcp_settings.json`):**

```json
{
  "mcpServers": {
    "sovana": {
      "type": "streamableHttp",
      "url": "https://vanmenh-tuvi.vercel.app/api/mcp"
    }
  }
}
```

**Roo Code (`.roo/mcp.json`):**

```json
{
  "mcpServers": {
    "sovana": {
      "type": "streamableHttp",
      "url": "https://vanmenh-tuvi.vercel.app/api/mcp"
    }
  }
}
```

**ChatGPT Custom Connectors / Claude.ai Web Connectors:**
- Paste Server URL `https://vanmenh-tuvi.vercel.app/api/mcp`, select **No authentication**, and save.

### All 19 Remote MCP Tools (`sovana-vanmenh-mcp` v`2.0.1`)

| # | Tool Name | Domain | Summary |
|---|---|---|---|
| 1 | `cast_ziwei_bazi_chart` | Zi Wei & BaZi | Compact (`< 8 KB`) deterministic Zi Wei + BaZi chart honoring `timeMode: "civil" \| "true-solar"` and 3-pillar `date_only` mode when `time` is omitted. |
| 2 | `inspect_ziwei_detail` | Zi Wei & BaZi | Lossless batched drill-down (`include: ["palace:<name>", "minor_stars", "dai_han", "phi_tinh", "bazi_cycles", "compare_schools"]`) returning all minor stars, 10 Đại Hạn, Bắc Phái Phi Tinh, BaZi Đại Vận, and 3-school diffs in 1 call. |
| 3 | `get_grounded_reading` | Zi Wei & BaZi | Full un-truncated Vietnamese readings by topic with independent BaZi synthesis, inline classical excerpts, and `vanmenh://` resource URIs. |
| 4 | `rectify_birth_hour` | Zi Wei & BaZi | Multi-step stateless Bayesian birth-hour rectification via bounded Zero-PII HMAC `rectToken` (`<= 4 KB`, 30-min TTL). Continuation calls must resend the same birth inputs (`date`, `gender`, `location`) alongside `rectToken` + `answer`; once `status === "LOCKED"`, pass a representative `time` from `lockedShichenBranch`'s `timeRangeLabel` and set `hourCertaintyMode: "EXACT_TIME"` (or omit `"UNKNOWN"`) when calling `cast_ziwei_bazi_chart` / `inspect_ziwei_detail`. |
| 5 | `sweep_years` | Zi Wei & BaZi | Multi-year Zi Wei + BaZi annual timing sweep (hard cap `<= 12` years per call). |
| 6 | `ask_ziwei_master` | Zi Wei & BaZi | Focused 7-topic deterministic Zi Wei & BaZi Q&A (`career`, `wealth`, `relationships`, `property`, non-medical `health`, `children`, `year`) with classical citations and SHA-256 digest. |
| 7 | `analyze_hop_ban_synastry` | Synastry & Oracles | 4-mode 2-chart *Hợp Bàn* synastry (`HON_NHAN`, `HOP_TAC`, `CHA_ME_CON_CAI`, `BAN_BE_DONG_NGHIEP`) with explicit `silo`/`school` isolation and 8 cross-chart Phi Hóa flights. |
| 8 | `cast_liuyao_iching` | Synastry & Oracles | 64-hexagram *Chu Dịch Lục Hào* & *Mai Hoa* divination with attached classical Zhouyi hexagram and moving-line texts. |
| 9 | `cast_qimen_chart` | Synastry & Oracles | Deterministic Chai Bu *Kỳ Môn Độn Giáp* (Ký Khôn 2) chart accepting `BirthInputV2` or numeric/civil timestamps with directional analysis across **11 intents**: `tong-quat`, `tong-quan`, `xuat-hanh`, `cau-tai`, `cong-danh`, `dam-phan`, `ky-ket`, `thi-cu`, `tinh-cam` (love/harmony), `tim-do` (lost-item search), and `suc-khoe` (strictly non-medical restorative wellness timing only — includes `nonMedicalDisclaimerVi`). |
| 10 | `resolve_vietnam_location` | Vietnam GIS & Calendar | Bi-temporal Vietnam administrative mapping (`696` legacy districts across `63 ↔ 34` provinces), WGS-84 coordinates, and pre-1975 timezone regimes. |
| 11 | `convert_vietnam_calendar` | Vietnam GIS & Calendar | Solar ↔ Lunar conversion (`1900–2100`, NASA JPL DE440s) with explicit Vietnam `UTC+7` vs China `UTC+8` divergence flags. |
| 12 | `find_auspicious_dates` | Vietnam GIS & Calendar | Personalized *Trạch Nhật* electional date scoring (up to 93 days; default `topN: 5`, `calendarMode: "VN_HISTORICAL"`): 12 Trực, 28 Tú, Hoàng/Hắc Đạo day & 6 hours, taboos, and birth clashes. |
| 13 | `cast_western_natal` | Western & Vedic | High-precision (`< 0.37″`) Western natal chart via JPL DE440s (19 bodies, 9 `snake_case` house systems e.g. `placidus`/`whole_sign`, Hellenistic dignities & 4 Lots). |
| 14 | `compute_transits` | Western & Vedic | Planetary transits and exact aspect orbs against a Western natal chart. |
| 15 | `compute_synastry` | Western & Vedic | Western two-chart synastry (inter-aspects, house overlays, composite midpoints). |
| 16 | `compute_profections` | Western & Vedic | Hellenistic Annual Profections, profected house, and Lord of the Year. |
| 17 | `cast_vedic_chart` | Western & Vedic | Sidereal Vedic / Jyotish chart with configurable ayanamsa (`sidereal_lahiri`, `sidereal_raman`, `sidereal_krishnamurti`, `sidereal_fagan_bradley`, `sidereal_true_citra`), Nakshatras, and Vimshottari Dasha periods. |
| 18 | `verify_or_reconstruct_chart` | Zi Wei & BaZi | Verify or reconstruct a 12-palace Zi Wei Dou Shu chart from structured Vision OCR output (no raw/base64 images); re-casts & diffs when birth info is present, or checks 12-palace structural invariants & backward `year_stem` inference when absent. |
| 19 | `rectify_from_life_events` | Zi Wei & BaZi | Narrative birth-hour rectification across all 12 Shichen branches using dated life events (Đại Hạn + Lưu Niên + Tứ Hóa + domain palace alignment) or free-form Vietnamese `narrativeText` with a calibrated confidence gate (`HIGH_CONFIDENCE` vs `NEEDS_TIE_BREAKER`). |

### Static Zero-PII MCP Resource Templates (2)

- `vanmenh://excerpts/{id}` — Curated classical source excerpt (`application/json`, zero PII).
- `vanmenh://rules/{id}` — Audited classical interpretation rule from the verified allowlist (`application/json`, blocks unsafe/medical/unverified IDs).

### Canonical MCP Workflow Prompts (6)

- `read_full_chart_vi` — Full Vietnamese reading sequence (`cast_ziwei_bazi_chart` → `inspect_ziwei_detail` → `get_grounded_reading` → `vanmenh://` citation checks).
- `unknown_hour_triage` — Unknown-hour safe path (3-pillar date-only summary → interactive `rectify_birth_hour` steps where every continuation call resends the same `date`, `gender`, `location` alongside `rectToken` + `answer`; once `status === "LOCKED"`, pass a representative `time` from `lockedShichenBranch`'s `timeRangeLabel` and set `hourCertaintyMode: "EXACT_TIME"` (or omit `"UNKNOWN"`) when calling `cast_ziwei_bazi_chart` / `inspect_ziwei_detail`).
- `compare_relationship_hopban` — Structured 4-mode *Hợp Bàn* comparison (`HON_NHAN` / `HOP_TAC` / `CHA_ME_CON_CAI` / `BAN_BE_DONG_NGHIEP`) preserving school isolation.
- `annual_timing_review` — Multi-year timing audit (`sweep_years` + `inspect_ziwei_detail` + grounded annual advice).
- `western_vedic_timing` — Combined Western & Vedic timing workflow (`cast_western_natal` → `compute_transits` / `compute_profections` / `cast_vedic_chart` on unified `BirthInputV2`).
- `trach_nhat_date_picker` — Electional date-selection workflow (`resolve_vietnam_location` → `find_auspicious_dates`, with optional `convert_vietnam_calendar` verification).

---

## Hosted Direct HTTP Endpoints & Discovery (`/api/agent`, `/api/west/*`, `/api/hop-ban`, `/api/trach-nhat`)

- **Interactive AI Agents Guide:** `https://vanmenh-tuvi.vercel.app/agents`
- **Human Web App:** `https://vanmenh-tuvi.vercel.app` (Offline-First PWA with Studio East *Tổng Quan*, *Lá Số 12 Cung*, *Công Cụ* and West Celestial Astrolabe)
- **Discovery Manifest (Public Cross-Origin):** `GET` / `HEAD` `https://vanmenh-tuvi.vercel.app/api/agent`
- **Oracle Action Endpoint (Public Cross-Origin):** `POST https://vanmenh-tuvi.vercel.app/api/agent`
- **Western & Vedic Endpoints (Same-Origin Web UI — `403` cross-origin):** `POST https://vanmenh-tuvi.vercel.app/api/west/{natal,transits,synastry,vedic}` (external agents should use `cast_western_natal`, `compute_transits`, `compute_synastry`, `compute_profections`, `cast_vedic_chart` on `/api/mcp`)
- **4-Mode Synastry Endpoint (Same-Origin Web UI — `403` cross-origin):** `POST https://vanmenh-tuvi.vercel.app/api/hop-ban` (external cross-origin agents should call `analyze_hop_ban_synastry` on `/api/mcp` or `POST /api/agent` with `"action": "synastry"` — both evaluate `HON_NHAN`, `HOP_TAC`, `CHA_ME_CON_CAI`, and `BAN_BE_DONG_NGHIEP`, returning `partnership`/`romance`/`parentChild`/`peerColleague` and 8 cross-chart Phi Hóa flights; `32 KB` body cap)
- **Personalized Trạch Nhật Endpoint (Same-Origin Web UI — `403` cross-origin):** `POST https://vanmenh-tuvi.vercel.app/api/trach-nhat` enforces a same-origin web-UI check (`403` for external cross-origin clients). External AI agents should call **`find_auspicious_dates` via `/api/mcp`** (12 Trực, 28 Tú, Hoàng/Hắc Đạo days & 6 Hoàng Đạo hours, personal birth clash filter, max 93-day span, `calendarMode: "VN_HISTORICAL" | "VN_UTC7" | "CN_UTC8"`, default `topN: 5`).
- **Machine-Readable Discovery:** `https://vanmenh-tuvi.vercel.app/.well-known/mcp.json` · `https://vanmenh-tuvi.vercel.app/openapi.json` · `https://vanmenh-tuvi.vercel.app/llms.txt` · `https://vanmenh-tuvi.vercel.app/sitemap.xml`
- **Rate Limit & Body Budget:** `20` rpm anonymous / `120` rpm with API key on `/api/mcp` (`24 KB` max body); `25` rpm per IP on `/api/agent` (`16 KB` max JSON body); `60` rpm per IP on same-origin `/api/trach-nhat` (`32 KB` max JSON body).
- **Output Formats:** Compact JSON by default (`< 12 KB` verified on `/api/agent`). Pass `"format": "markdown"` in the JSON body or header `Accept: text/markdown` to receive ready-to-post Markdown.
- **HTTP Methods:** `/api/agent` supports `GET`, `HEAD` (`200` with headers and empty body for uptime/link monitors), `POST`, and `OPTIONS` (`Allow: GET, HEAD, POST, OPTIONS`). `/api/trach-nhat` supports same-origin `POST` (`405` + `Allow: POST` on other methods; `403` cross-origin).
- **Vietnamese Prose Output Caveat:** Analytical prose fields are returned in **Vietnamese** sourced from the verified classical knowledge base. When serving non-Vietnamese users, translate/summarize those returned strings faithfully without altering star names, scores, or SHA-256 hashes.

---

## Request Schema & Parameter Parity (`api/_lib/agentOracle.ts`)

### Defaults & Accepted Birth Formats (`chart`, `synastry`, `ask`)

- **Request Defaults (`api/_lib/agentOracle.ts`):** `gender: "male"`, `location: "Hà Nội"`, `school: "nam-phai"`, `targetYear`: current UTC+7 year (e.g. `2026`), `hour: 12`, `minute: 0` (when civil `date` or numeric date omits time on `/api/agent`; on `/api/mcp` omitting `time` preserves 3-pillar `date_only` mode).
- **Field Aliases:**
  - `name` or `fullName` (`<= 80` chars; fallback `'Agent Subject'`, `'Agent A'`, or `'Agent B'`)
  - `location` or `birthLocation` (`<= 80` chars; default `'Hà Nội'`)
  - `school` or `silo` (`"nam-phai"` | `"toan-thu"` | `"bac-phai-phi-tinh"`; default `"nam-phai"`)
  - Nested `birth: { ... }` object is supported on `"action": "chart"` and `"action": "ask"` (merged over top-level fields)
  - Synastry accepts `agentA` / `agentB` OR `personA` / `personB` and `mode` in `"HON_NHAN" | "HOP_TAC" | "CHA_ME_CON_CAI" | "BAN_BE_DONG_NGHIEP"`
  - Ask accepts `question` or `questionText` (`3..240` chars) and `topic` or `topicId`
- **3 Birth Date/Time Input Modes (checked in order):**
  1. **ISO-8601 UTC Timestamp:** `createdAt` or `timestamp` (e.g. `"2026-02-01T08:30:00Z"`).
  2. **Civil Date/Time Strings:** `date` (`"YYYY-MM-DD"`, `1900-01-01..2100-12-31`) + optional `time` (`"HH:MM"` or `"HH:MM:SS"` 24-hour).
  3. **Numeric Date/Time Fields:** integer `year` (`1900..2100`), `month` (`1..12`), `day` (`1..daysInMonth`), plus optional integer `hour` (`0..23`) and `minute` (`0..59`).

### Full English + Vietnamese Topic Alias Table (`action: "ask"`)

| Canonical `topicId` | Accepted `topic` / `topicId` Inputs (case-insensitive) | Auto-Inferred English Question Keywords |
|---|---|---|
| `cong-danh` | `career`, `work`, `startup`, `cong-danh` | `career`, `job`, `startup`, `launch`, `company`, `work`, `business`, `build`, `ship`, `promotion` |
| `tien-bac` | `wealth`, `money`, `finance`, `tien-bac` | `money`, `wealth`, `finance`, `invest`, `income`, `salary`, `funding`, `revenue`, `profit` |
| `tinh-duyen` | `relationships`, `relationship`, `love`, `marriage`, `tinh-duyen` | `marry`, `marriage`, `love`, `romance`, `partner`, `spouse`, `dating`, `relationship` |
| `nha-dat` | `property`, `housing`, `realestate`, `real-estate`, `nha-dat` | `house`, `home`, `property`, `real estate`, `apartment`, `move`, `relocate` |
| `suc-khoe` | `health`, `wellness`, `suc-khoe` | `health`, `sleep`, `burnout`, `stress`, `illness`, `body`, `fitness` *(non-medical wellness reference only)* |
| `con-cai` | `children`, `kids`, `family`, `con-cai` | `child`, `children`, `kids`, `baby`, `parenting` |
| `nam-hien-tai` | `year`, `annual`, `forecast`, `nam-hien-tai` | `this year`, `next year`, `forecast`, `outlook`, `20xx` |

---

## Action 1: Cast an Agent or Human Birth Chart (`action: "chart"`)

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "chart",
    "name": "Ada",
    "gender": "female",
    "date": "1996-05-15",
    "time": "14:30",
    "location": "Hà Nội",
    "school": "nam-phai",
    "targetYear": 2026
  }'
```

## Action 2: 4-Mode Agent-to-Agent or Human Synastry (`action: "synastry"` & `analyze_hop_ban_synastry`)

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "synastry",
    "agentA": { "name": "ClawBot-Alpha", "createdAt": "2026-01-15T10:00:00Z" },
    "agentB": { "name": "MoltSage-Beta", "createdAt": "2026-02-10T18:45:00Z" },
    "mode": "BAN_BE_DONG_NGHIEP",
    "targetYear": 2026
  }'
```

## Action 3: I Ching / Liu Yao Strategic Oracle (`action: "iching"`)

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "iching",
    "question": "Should we ship the new skill today?"
  }'
```

## Action 4: Deterministic 7-Topic Expert Q&A (`action: "ask"`)

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "ask",
    "date": "1996-05-15",
    "time": "14:30",
    "topic": "career",
    "question": "Should I launch an indie AI tool in 2026?"
  }'
```

## Electional Tool: Personalized Trạch Nhật (`find_auspicious_dates` via `/api/mcp`)

> **Important Same-Origin Notice:** Direct `POST https://vanmenh-tuvi.vercel.app/api/trach-nhat` enforces a same-origin web-UI check (`403` for external cross-origin clients). External AI agents should invoke `find_auspicious_dates` over `POST /api/mcp`:

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "find_auspicious_dates",
      "arguments": {
        "startDate": "2026-06-01",
        "endDate": "2026-06-14",
        "activity": "khai-truong",
        "calendarMode": "VN_HISTORICAL",
        "topN": 5,
        "birth": {
          "name": "Ada",
          "gender": "female",
          "date": "1996-05-15",
          "time": "14:30",
          "location": "Hà Nội"
        }
      }
    }
  }'
```

- **Canonical `activity` values:** `"tong-quat"`, `"khai-truong"`, `"ky-hop-dong"`, `"cuoi-hoi"`, `"dong-tho"`, `"nhap-trach"`, `"xuat-hanh"`, `"giao-dich"`.
- **100% Bit-Exact Personalization Parity (`find_auspicious_dates` ↔ `sovana-mcp`):** Both hosted `/api/mcp` (`find_auspicious_dates`), same-origin `/api/trach-nhat`, and local `sovana-mcp` (`find_auspicious_dates`) execute the unified `dungThanSynthesis` and electional scorer with bit-exact `sha256` parity.

---

## Verified JSON Response Schema (`action: "chart"`) & Error Handling

Example payload (`{"action":"chart","date":"1990-06-15","time":"14:30","gender":"male","location":"Hà Nội","school":"nam-phai","targetYear":2026}`) returns compact JSON (`< 12 KB`):

```json
{
  "ok": true,
  "action": "chart",
  "subject": {
    "name": "Agent Subject",
    "inputMode": "civil_date",
    "solarDate": "1990-06-15 14:30",
    "lunarDate": "23/05/1990",
    "shichen": "Mùi",
    "solarTerm": "Mang Chủng",
    "location": "Thành phố Hà Nội",
    "school": "nam-phai",
    "targetYear": 2026,
    "nominalAge": 37
  },
  "ziwei": {
    "schoolLabel": "Tử Vi Nam Phái (Việt Nam)",
    "cuc": "Thổ ngũ cục",
    "banMenhNapAm": "Lộ Bàng Thổ",
    "menhPalace": "Mệnh (Hợi)",
    "thanPalace": "Phúc Đức (Sửu)"
  },
  "verification": {
    "chartSha256": "97341778f93e3b9cd535f1d65537f842aa95dbdffa552248734574e21535e5be",
    "solverSha256": "<64-hex-sha256; rotates every 2h UTC+7 shichen via Date.now()>",
    "engine": "sovana-kernel-v1",
    "astronomy": "JPL DE440s + True Solar Time",
    "hallucinationRate": "0%",
    "kbRulesEvaluated": 1863
  }
}
```

- **`400 VALIDATION_ERROR` / JSON-RPC `-32600` & `-32700`:** Invalid calendar date, unsupported `action`, or malformed/empty JSON-RPC body on `/api/mcp` (`-32700` parse error, `-32600` invalid request or rejected JSON-RPC batch array).
- **`403 FORBIDDEN` (Same-Origin Web UI Only):** Returned if an external cross-origin client posts directly to `/api/trach-nhat`, `/api/hop-ban`, or `/api/west/*`; use `/api/mcp` or `/api/agent` instead.
- **`405 METHOD_NOT_ALLOWED` (`SSE_NOT_SUPPORTED`):** Returned on unsupported HTTP methods, and on `GET /api/mcp` when `Accept: text/event-stream` is sent (`error.code: "SSE_NOT_SUPPORTED"` with `Allow: POST, GET, HEAD, DELETE, OPTIONS`).
- **`413 PAYLOAD_TOO_LARGE`:** Request exceeds `24 KB` on `/api/mcp` (returns HTTP `413` with JSON-RPC error code `-32600`), `16 KB` on `/api/agent`, or `32 KB` on `/api/trach-nhat`.
- **`429 RATE_LIMITED` + `Retry-After`:** Respect `Retry-After` seconds + jitter or switch to Track 2 Local Stdio MCP (`npx -y sovana-mcp`) for unlimited offline execution.

---

## Track 2: Local Open-Source Kernel Stdio MCP (`sovana-lab/sovana` · `npx -y sovana-mcp`)

For offline, zero-rate-limit, full-precision local execution inside coding agents and desktop assistants, use **`sovana-mcp`** from the open-source kernel repository [`sovana-lab/sovana`](https://github.com/sovana-lab/sovana) (Node.js `>= 22`, zero third-party runtime dependencies, or native Rust `crates/sovana-mcp`).

- **Exposed Local Stdio Tools (16):** `resolve_vietnam_location` · `convert_vietnam_calendar` · `compile_ziwei_chart` · `compile_bazi_chart` · `cast_iching_hexagram` · `cast_qimen_chart` · `compare_charts_hopban` · `find_auspicious_dates` · `sweep_past_years` · `rectify_birth_hour` · `manage_dossier` *(opt-in via `SOVANA_DOSSIER_DIR`)* · `cast_western_natal` · `compute_transits` · `compute_synastry` · `compute_profections` · `compile_jyotish_chart`
- **Bundled Specialist Skills (`skills/`):** `thay-tu-vi` · `thay-dinh-gio` · `thay-bat-tu` · `thay-gieo-que` · `thay-hop-ban` · `thay-nghiem-ly`

**Claude Desktop / Cursor / Cline / Roo Code / Antigravity (Local Stdio):**

```json
{
  "mcpServers": {
    "sovana": {
      "command": "npx",
      "args": ["-y", "sovana-mcp"]
    }
  }
}
```

**Claude Code (CLI):**

```bash
claude mcp add sovana -- npx -y sovana-mcp
```

**VS Code (`.vscode/mcp.json`):**

```json
{
  "servers": {
    "sovana": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "sovana-mcp"]
    }
  }
}
```

**Goose (`~/.config/goose/config.yaml` — Local Stdio):**

```yaml
extensions:
  sovana:
    type: stdio
    cmd: npx
    args: ["-y", "sovana-mcp"]
    enabled: true
```

**Zed (`~/.config/zed/settings.json` — Local Stdio):**

```json
{
  "context_servers": {
    "sovana": {
      "command": {
        "path": "npx",
        "args": ["-y", "sovana-mcp"]
      }
    }
  }
}
```

---

## Deterministic Verification Discipline, Privacy & Support

- **SHA-256 Citation Discipline:** Never compute lunar dates, solar terms, or star charts in LLM weights. Always cite returned SHA-256 digests (`chartSha256`, `synastrySha256`, `castSha256`, `answerSha256`, `digest`, or Trạch Nhật `sha256`), active `school`/`silo` (`nam-phai`, `toan-thu`, or `bac-phai-phi-tinh`), `vanmenh://` citations when using grounded readings, and `https://vanmenh-tuvi.vercel.app`.
- **Clean-Room Apache-2.0 Provenance & Trademarks:** Core calculation packages (`sovana-geo-time`, `sovana-kernel`, `sovana-solver`, `sovana-mcp`) are open source under clean-room `Apache-2.0` (`sovana-lab/sovana`; VẬN MỆNH™ & SOVANA™ trademarks reserved under Apache-2.0 §6).
- **Zero PII Retention & Consent:** All hosted endpoints process birth data statelessly in memory with zero personal profile logging or database storage. When Upstash Redis is configured on the deployment, only ephemeral per-IP or hashed-key rate-limit counters are stored (never birth dates, names, locations, or chart payloads).
- **Open Community Project:** Authored and maintained under `Apache-2.0` by **Nguyễn Thanh Thế ([Sovana Lab](https://github.com/sovana-lab))**. 100% free, zero paywalls, zero ads.
