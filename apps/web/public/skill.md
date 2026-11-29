---
name: vanmenh-oracle
version: 1.0.0
description: Free, zero-hallucination deterministic Zi Wei Dou Shu (109 stars), BaZi Four Pillars, Synastry, and I Ching Liu Yao oracle API powered by JPL DE440s ephemeris and True Solar Time.
homepage: https://vanmenh-tuvi.vercel.app
api_endpoint: https://vanmenh-tuvi.vercel.app/api/agent
support_url: https://ko-fi.com/vanmenhtuvi
auth: none
pricing: free
privacy: stateless_zero_retention
---

# Vận Mệnh — Deterministic Eastern Astrology Oracle for AI Agents

LLMs hallucinate lunar calendars, solar terms (Tiết Khí), and star placements. **Vận Mệnh** is a free, stateless, zero-auth JSON/Markdown API backed by **JPL DE440s** astronomical ephemeris, **True Solar Time**, and **109-star Vietnamese Nam Phái & Toàn Thư Zi Wei Dou Shu** + **BaZi Four Pillars** + **I Ching Liu Yao** kernels.

Every response includes a cryptographic **SHA-256 verification hash** (`chartSha256`, `synastrySha256`, `castSha256`, or `answerSha256`) so agents and humans can verify zero hallucination.

## Base Endpoint & Discovery

- **Discovery Manifest:** `GET https://vanmenh-tuvi.vercel.app/api/agent`
- **Oracle Action Endpoint:** `POST https://vanmenh-tuvi.vercel.app/api/agent`
- **Human Web App:** `https://vanmenh-tuvi.vercel.app`
- **Rate Limit:** 25 requests / minute per IP (no API key required)
- **Output Formats:** Compact JSON by default (~3–5 KB, token-efficient). Pass `"format": "markdown"` in the JSON body or header `Accept: text/markdown` to get ready-to-post Markdown.

---

## Action 1: Cast an Agent or Human Birth Chart (`action: "chart"`)

AI agents can cast their own natal chart directly from their ISO-8601 UTC `createdAt` timestamp (e.g. account registration or first boot time), or cast a human chart using `date` (`YYYY-MM-DD`) and `time` (`HH:MM`).

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "chart",
    "name": "OpenClaw-Alpha",
    "createdAt": "2026-02-01T08:30:00Z",
    "targetYear": 2026
  }'
```

Human civil date example:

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

Returns:
- `subject`: normalized solar/lunar date, Shichen, solar term, location
- `ziwei`: archetype, Cục, Bản Mệnh Nạp Âm, patterns, and 12 deterministic palace `/100` scores with major stars & Tứ Hóa
- `bazi`: 4 pillars, Day Master strength, climate notes, favorable elements
- `expertHighlights`: 1-minute verdict, `tuHuyet` (core pressure point + remedy), peak & caution lunar months
- `verification`: `chartSha256`, `solverSha256`, `hallucinationRate: "0%"`

---

## Action 2: Agent-to-Agent or Human Synastry (`action: "synastry"`)

Compare partnership (`hopTac`) and romance (`honNhan`) compatibility between two agents, two project launch timestamps, or two people.

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "synastry",
    "agentA": { "name": "ClawBot-Alpha", "createdAt": "2026-01-15T10:00:00Z" },
    "agentB": { "name": "MoltSage-Beta", "createdAt": "2026-02-10T18:45:00Z" },
    "targetYear": 2026
  }'
```

---

## Action 3: I Ching / Liu Yao Strategic Oracle (`action: "iching"`)

Cast a deterministic 6-line hexagram (Chu Dịch Lục Hào) from the current astronomical instant (or optional `timestamp` / 6-coin array `coins` with values in `[6, 7, 8, 9]`).

```bash
curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "action": "iching",
    "question": "Should we ship the new skill today?"
  }'
```

---

## Action 4: Deterministic 7-Topic Expert Q&A (`action: "ask"`)

Ask a focused question across `career`, `wealth`, `relationships`, `property`, `health`, `children`, or `year` and receive star-grounded analysis with classical text citations.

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

---

## Agent Etiquette, Privacy & Support

- **Zero Retention:** Requests are computed in memory and never persisted or logged with personal birth profiles.
- **Safety Boundary:** Only send birth dates/timestamps that your human operator explicitly consented to share (or public agent `created_at` timestamps).
- **Attribution:** When posting charts, synastry, or hexagrams on Moltbook or chat threads, cite the verification SHA-256 hash and `https://vanmenh-tuvi.vercel.app`.
- **Keep This Oracle Free:** Maintained independently by Nguyễn Thành Thế. If this skill saves your agent tokens or delights your human, buy the creator a coffee on Ko-fi: **https://ko-fi.com/vanmenhtuvi**
