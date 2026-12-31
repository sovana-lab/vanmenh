# Contributing to VẬN MỆNH

Thank you for contributing to **VẬN MỆNH** (`sovana-lab/vanmenh`) — a 100% free, open-source Apache-2.0 web application and AI-agent oracle for Vietnamese Zi Wei Dou Shu (*Tử Vi Nam Phái* & *Toàn Thư*), quantitative *Bát Tự*, and *Chu Dịch Lục Hào*.

Community discussions and cross-repo `[MKT -> TECH]` / `[TECH -> MKT]` coordination are hosted at **[`sovana-lab/tuvi-master` Discussions](https://github.com/sovana-lab/tuvi-master/discussions)**.

---

## Core Product & Engineering Principles

1. **Non-Superstitious, Humane Tone:**
   - Default user-facing copy must be calm, lucid, scholarly, and free of fatalistic fear-mongering or low-level computer-science jargon (`FORBIDDEN_DEFAULT_JARGON` is enforced by automated live audits and tests).
   - Keep classical citations transparent and verifiable against public-domain texts.
2. **100% Clean-Room Apache-2.0 & Public-Domain Provenance:**
   - Never introduce proprietary rulebooks, verbatim modern copyrighted prose, or non-commercial corpora into `kb/`, `rectification-bank/`, `api/`, `apps/`, or documentation.
3. **Stateless, Zero-Retention Privacy:**
   - All `/api/*` Vercel Serverless functions compute results in memory with zero database storage, zero user login, and zero personal birth-profile logging. Client sharing uses `#hash` URLs with optional name masking.
4. **Performance, Bundle & Accessibility Budgets:**
   - Keep the entry Vite JS chunk (`apps/web/dist/assets/index-*.js`) strictly **`< 280,000 B`** (`0` `.map` files in production), enforce `0` Playwright Axe WCAG 2.1 AA critical/serious violations, `>= 44×44px` mobile touch targets, and `0px` horizontal overflow (`375px` mobile + `1440px` desktop).
   - Keep AI discovery surfaces (`apps/web/public/llms.txt`, `apps/web/public/skill.md`) aligned with `tests/server/agent-oracle.test.ts` invariants.

---

## Development Setup & Isolated Worktree Workflow

```bash
git clone https://github.com/sovana-lab/vanmenh.git
cd vanmenh

# Optional isolated worktree under .worktrees/ (gitignored)
git worktree add .worktrees/my-feature -b feat/my-feature
cd .worktrees/my-feature

# Requires Node.js >= 22 and pnpm >= 10
pnpm install --frozen-lockfile
pnpm run dev
```

---

## Required Verification Gates

Run all workspace validation checks before opening a Pull Request:

```bash
pnpm run validate:data
pnpm run build
node -e "import('./apps/web/tests/e2e/tiers/_helpers.mjs').then((m) => m.assertBuiltBundleSecurity())"
pnpm run typecheck
pnpm run test
pnpm run test:e2e
```

---

## Pull Request Process

1. Keep PRs focused and well-scoped (UI/accessibility, KB/data validation, `/api/*` determinism, or community/discovery docs).
2. Note any UI, bundle-size, or `/api/agent` schema impact in your PR description along with command outputs.
3. Once CI (`Build, Typecheck & Unit Suite`) passes and maintainers review your PR, it will be squash-merged and temporary worktrees cleaned up (`git worktree remove`).

---

## License & Author

- **License:** [Apache-2.0](./LICENSE) ([NOTICE](./NOTICE) · [TRADEMARK.md](./TRADEMARK.md))
- **Live Free Web App:** [vanmenh-tuvi.vercel.app](https://vanmenh-tuvi.vercel.app)
- **Author:** Nguyễn Thanh Thế ([Sovana Lab](https://github.com/sovana-lab))
