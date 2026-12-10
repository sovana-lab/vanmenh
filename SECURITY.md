# Security Policy

## Zero-PII Architecture

**VẬN MỆNH** is engineered to operate with **zero server-side PII storage**:
- Birth dates, birth times, names, and locations are used solely for ephemeral deterministic calculation and are never persisted in server databases or logs.
- Saved profiles remain strictly in the user's own browser (`localStorage`).
- Production web builds enforce zero source-map leakage (`0` `.map` files) and strict CSP/security headers verified in CI (`assertBuiltBundleSecurity()`).

## Supported Versions

Only the latest deployment on the `main` branch (`https://vanmenh-tuvi.vercel.app`) is actively supported with security updates.

## Reporting a Vulnerability

If you discover a security vulnerability, XSS vector, PII leak, or dependency issue:

1. **Do not** open a public GitHub issue with exploit details.
2. Report privately via [GitHub Security Advisories](https://github.com/sovana-lab/vanmenh/security/advisories/new) on `sovana-lab/vanmenh`.
3. Include steps to reproduce, affected URL/component, and potential impact.

We aim to acknowledge reports within 48 hours and ship a verified fix as quickly as possible.
