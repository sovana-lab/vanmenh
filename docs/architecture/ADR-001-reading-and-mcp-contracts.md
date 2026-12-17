# ADR-001: Frozen Shared Contracts & Server-Only Engine Boundary

- **Status:** Accepted (Frozen 2026-12-16)
- **Deciders:** Nguyễn Thanh Thế (`@nguyenthanhthe`)
- **Applies to:** `PR A1` (Web Reading v2 / Live v1), `PR A2` (Verified LLM & Ops), `PR B` (Remote MCP Platform v2)
- **Related Specs:**
  - `docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md`
  - `docs/designs/2026-12-16-remote-mcp-platform-v2.md`

## Context

Prior to `ADR-001`, browser components under `apps/web/src/components/plain-reading/` duplicated ~616 KB of Tử Vi and Bát Tự reading rule engines alongside `shared/`, introducing a 4-way circular dependency cycle (`tanBienExpandedRules` ↔ `tanBienWave3Rules` ↔ `topicEvidenceCore` ↔ `topicEvidenceExpandedTopics`) and bloating `POST /api/chart/bundle` responses to ~773 KB. Meanwhile, Web (`PR A1`/`PR A2`) and Remote MCP (`PR B`) lacked a single frozen contract for reading documents, verified LLM drafts, birth inputs, and classical corpus URIs.

## Decision

### 1. Strict 4-Tier Acyclic Architecture (`shared/`)

| Tier | Directory | Allowed Imports | Allowed Consumers |
| :--- | :--- | :--- | :--- |
| **Tier 0** | `shared/contracts/` | Sibling `shared/contracts/*` only (`< 5 KB` browser-safe, pure types & tiny URI guards) | `apps/web/`, `api/`, `shared/engine/` |
| **Tier 1** | `shared/engine/helpers/` | Tier 0 only | `api/`, `shared/engine/` |
| **Tier 2** | `shared/engine/rules/` | Tier 0 + Tier 1 (`0` cross-rule imports) | `api/`, `shared/engine/` |
| **Tier 3** | `shared/engine/composer/` | Tiers 0–2 | `api/` |

**Hard Enforcement:**
- `apps/web/src/` MUST NEVER import anything from `shared/engine/` (verified by `tests/server/contracts-boundary.test.ts` and `tests/server/bundle-security.test.ts`).
- `shared/contracts/` MUST NEVER import `shared/engine/`, `api/`, `sovana-*`, or `@vanmenh/kb`.
- `shared/` MUST maintain `0` circular import edges (verified by `tests/server/shared-engine-acyclic.test.ts`).

### 2. Four Frozen Contracts in `shared/contracts/`

1. **`ReadingDocumentV2` (`shared/contracts/readingDocument.ts`, `schemaVersion: '2.0.0'`):**
   - Single server-authored document powering all 4 Web reading surfaces (`PlainReadingView`, `DateReading`, `PalaceEditorialSheet`, `PrintFullDossier`) and Remote MCP tools (`PR B`).
   - Fixed 6 chapters (`ban-than`, `nghe`, `tai-dien`, `tinh-cam`, `tat-ach`, `theo-nam`), chart-grounded `hero`, independent `baziBlock`, single `provenance` drawer per chapter, `palaceDetailsByBranch` for all 12 palaces (including the 5 non-default palaces), `dateReading` for unknown-hour bundles, and single `methodologyFooterVi`.
2. **`ReadingDraftV2`, `EntityHandleEntry`, `EnhanceTokenClaims` (`shared/contracts/groundedReadingTypes.ts`, `schemaVersion: '2.0.0'`):**
   - Tokenized entity handle contract (`[[S*]]`, `[[B_S*]]`, `[[P*]]`, `[[R*]]`, `[[BZ*]]`) for `PR A2`, keeping provenance generation deterministic on the server and `enhanceToken` strictly Zero-PII.
3. **`BirthInputV2` + Legacy Aliases (`shared/contracts/birthInput.ts`):**
   - Flat normalized birth input shared between Web and Remote MCP (`PR B`), with typed union support for legacy `date+school`, numeric `year/month/day`, and nested `birth.utcIso` formats.
4. **Classical Corpus URI Registry (`shared/contracts/corpusRegistry.ts`):**
   - Clean `vanmenh://excerpts/{id}` and `vanmenh://rules/{id}` URI builders and parser.
   - Hard-blocks medical sections (`II.11.*`), blocked section (`II.13.3.46`), missing source sections (`III.3.2.16–18`), and raw internal KB IDs (`VM-*`). Raw `kb/vanmenh_rules.json` is never exposed.

### 3. Platform Guardrails

- Vercel Serverless Function count directly under `api/` MUST remain `<= 12` (zero new route files under `api/`).
- No PII (`fullName`, raw birth date/time, coordinates, `profileId`) may appear in evidence packets, `enhanceToken`, cache keys, or telemetry logs.
- Vendor WASM tarballs (`vendor/sovana-*-0.7.0.tgz`) remain untouched.

## Consequences

- Parallel `PR A1`, `PR A2`, and `PR B` streams can develop independently against a frozen TypeScript contract with zero schema drift.
- Browser bundle stays lean (`< 280 KB` entry JS, `0 .map`, `0` engine leakage) while server-side prose and rule upgrades deploy without bloating client JavaScript.
