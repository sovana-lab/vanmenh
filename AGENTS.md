# AGENTS.md — VẬN MỆNH (`sovana-lab/vanmenh`)

Single-source operating contract for all AI agents (Local, Cloud, CI) and human contributors.
Read `DESIGN.md` (UI/UX truth) and `CONTRIBUTING.md` before modifying code.

## 1. Multi-Agent Territory Boundaries (Zero Merge Conflict)

Never edit outside your assigned territory in the same PR. Split cross-territory work into separate PRs.

| Territory | Owned Paths | Typical Agent |
| :--- | :--- | :--- |
| **Web UI & Design** | `apps/web/**`, `DESIGN.md`, `design-system/**` | Local UI / Design Agent |
| **API & Solver Sync** | `api/**`, `vendor/**`, `scripts/**` | Cloud Core / Backend Agent |
| **Governance & CI** | `.github/**`, `.coderabbit.yaml`, `AGENTS.md`, `SECURITY.md`, `CONTRIBUTING.md` | Maintainer / DevOps Agent |

## 2. Trunk-Based Git & Release Workflow

1. **Never push directly to `main`.** Always branch from up-to-date `main`: `feat/<slug>`, `fix/<slug>`, or `chore/<slug>`.
2. **Keep branches short-lived (1–3 days)** and scoped to one Issue or milestone.
3. **Commit checkpoints cleanly** using Conventional Commits (`feat(ui): ...`, `fix(api): ...`, `chore(ci): ...`).
4. **Open a Pull Request** targeting `main` using `.github/PULL_REQUEST_TEMPLATE.md`.
5. **Wait for all PR gates:** GitHub Actions CI (`Build, Typecheck & Unit Suite`) + CodeRabbit review + Vercel Preview URL.
6. **Human approval required** before Squash & Merge to `main` and before any `vercel --prod` deployment. Merged branches auto-delete.

## 3. Non-Negotiable Engineering Invariants

- **Bundle Budget:** Main JS entry chunk strictly `< 280,000 B` (`assertBuiltBundleSecurity()`), `0` `.map` files in `dist/`, and `chiron-sung-hk` lazy-loaded on demand.
- **Zero-PII Server Policy:** Never persist user birth data or names on servers; saved profiles stay strictly in browser `localStorage`.
- **Zero-Hallucination & Clean-Room:** Every reading/translation must derive deterministically from `WebFullBundle` and classical citations. Never introduce forbidden developer jargon on user-facing defaults.
- **Accessibility & Mobile Floor:** `0` Axe critical/serious violations, `0px` horizontal overflow across `360px`–`1440px`, `>= 44×44px` touch targets, controlled Dialog/Drawer focus & scroll-lock, and low-end mobile (Helio P35) smoothness (no `backdrop-filter` or full-viewport fixed blur `< 1024px`).
- **Dual Theme Fidelity:** Default theme is Imperial Sơn Mài (`son-mai`, `#120E0B` / `#D8B365` / `#C83219`); daylight opt-in is warm Dó-paper Hoàng Giấy (`hoang-giay`, `#EFE4CE` / `#18130F`). Maintain WCAG AA (`>= 4.5:1`) contrast on both.

## 4. Mandatory Verification Commands (Before Opening/Updating Any PR)

Run from repo root (`vanmenh/`):

```bash
pnpm run validate:data
pnpm run typecheck
pnpm run test
pnpm run test:guardrails
pnpm run build
node -e "import('./apps/web/tests/e2e/tiers/_helpers.mjs').then((m) => m.assertBuiltBundleSecurity())"
```

*(On Windows PowerShell 5.1, chain commands with `;` and check `$LASTEXITCODE` instead of `&&`.)*

If `apps/web/**` changed, also run Playwright + Axe 4-viewport audit (`1440×900`, `1280×800`, `390×844`, `360×800`):

```bash
node apps/web/tests/e2e/studio-v2-audit.e2e.mjs
```
