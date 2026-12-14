# Khao Hatke — Master Project Documentation

**Last Audited:** December 13, 2026
**Stack:** Next.js 14.2.5 (App Router) · React 18 · TypeScript · Tailwind CSS · MongoDB (`mongodb` 7.7.0)
**Audit Scope:** Full read-only inspection of source code, Git history, local MongoDB (`khao_hatke`), security controls, and automated/browser verification runs.

---

## Documentation Index

1. **[PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md)** — Product vision, target users, problem solved, objectives, and overall status.
2. **[TECHNOLOGY_STACK.md](./TECHNOLOGY_STACK.md)** — Complete inventory of frameworks, libraries, databases, and external APIs (active vs. unused).
3. **[SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md)** — Frontend, backend, API, auth, and MongoDB architecture with Mermaid diagrams.
4. **[FEATURE_AUDIT.md](./FEATURE_AUDIT.md)** — Feature-by-feature breakdown (files, DB collections, data provenance, and limitations).
5. **[DATABASE_DOCUMENTATION.md](./DATABASE_DOCUMENTATION.md)** — MongoDB collections, live counts, indexes, relationships, and data quality audit.
6. **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)** — Complete inventory of all 22 API route handlers, auth/CSRF/rate-limit rules, and payloads.
7. **[TEAMMATE_CHANGES.md](./TEAMMATE_CHANGES.md)** — Confirmed Git commit history by author (`nnandozz`, `yen`, `chhavi50`) vs. uncommitted working-tree work.
8. **[SECURITY_AUDIT.md](./SECURITY_AUDIT.md)** — Critical, High, and Medium security findings plus verified protections.
9. **[TESTING_REPORT.md](./TESTING_REPORT.md)** — Automated test suites (`40/40` cases across 4 suites), TypeScript, ESLint, build, and headless Chromium QA results.
10. **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** — Required environment variables, local vs. Atlas status, and pre-deployment blockers.
11. **[COMPLETED_PENDING_FEATURES.md](./COMPLETED_PENDING_FEATURES.md)** — Clear separation of Completed, Partially Completed, and Not Implemented features.
12. **[DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)** — Prioritized next engineering phases from P0 security fixes to scalability.

---

## Executive Snapshot
- **Code & Test Health:** `tsc --noEmit` (`0` errors), `npm run lint` (`0` warnings), `npm run build` (`23/23` pages), and all 4 integration suites (`test-customer-auth.mjs` 13/13, `test-discovery-engine.mjs` 10/10, `test-compare-engine.mjs` 9/9, `test-dish-comparison.mjs` 8/8) pass locally.
- **Top Blockers Before Public Production Launch:**
  1. Rotate exposed `MONGODB_URI` credentials in `.env.example` and configure MongoDB Atlas in deployment secrets.
  2. Add HTTP security headers and restrict `images.remotePatterns` (`hostname: "**"`) in `next.config.mjs`.
  3. Replace/enrich seeded `curated_demo` restaurants (missing `coordinates`) and June 2026 `Outdated`/`demo_simulated` pricing records.
