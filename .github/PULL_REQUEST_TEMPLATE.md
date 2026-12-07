## Summary
<!-- Describe what this PR changes and why -->

## Verification Checklist
- [ ] **Clean-Room AGPL-3.0 & Privacy:** Zero proprietary/non-commercial corpora and zero PII persistence introduced.
- [ ] **Tone & Jargon Guardrails:** Default UI stays calm, non-superstitious, and free of forbidden developer jargon (`FORBIDDEN_DEFAULT_JARGON`).
- [ ] **Data & Type Checks:** `pnpm run validate:data && pnpm run typecheck` passes.
- [ ] **Build & Bundle Budget:** `pnpm run build` passes with entry chunk `< 280,000 B` and `0` `.map` files (`assertBuiltBundleSecurity()`).
- [ ] **Unit & Integration Tests:** `pnpm run test` passes.
- [ ] **E2E & Accessibility** *(if UI changed)*: `pnpm run test:e2e` passes (`0` Axe critical/serious issues, `0px` horizontal overflow).
