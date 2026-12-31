## Summary
<!-- Describe what this PR changes, why, and link any related Issue (e.g., Closes #123) -->

## Territory & Agent Metadata
- **Territory:** <!-- [ ] Web UI (`apps/web/**`, `DESIGN.md`) | [ ] API/Core (`api/**`, `vendor/**`) | [ ] Governance/CI (`.github/**`, `AGENTS.md`) -->
- **Zero-Conflict Check:** `git diff --name-only main` touches ONLY files inside the declared territory above.
- **Vercel Preview URL:** <!-- Paste preview URL if UI changed -->

## Verification Checklist
- [ ] **Clean-Room Apache-2.0 & Privacy:** Zero proprietary/non-commercial corpora and zero server-side PII persistence introduced.
- [ ] **Tone & Jargon Guardrails:** Default UI stays calm, plain Vietnamese, and free of forbidden developer jargon (`FORBIDDEN_DEFAULT_JARGON`).
- [ ] **Data & Type Checks:** `pnpm run validate:data` and `pnpm run typecheck` pass.
- [ ] **Build & Bundle Budget:** `pnpm run build` passes with entry chunk `< 280,000 B` and `0` `.map` files (`assertBuiltBundleSecurity()`).
- [ ] **Unit, Integration & Guardrail Tests:** `pnpm run test` and `pnpm run test:guardrails` pass.
- [ ] **E2E & Accessibility** *(if `apps/web/**` changed)*: Playwright + Axe 4-viewport (`1440×900`, `1280×800`, `390×844`, `360×800`) passes with `0` critical/serious violations and `0px` horizontal overflow.
