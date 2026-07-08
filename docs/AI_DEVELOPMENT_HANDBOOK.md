# AI Development Handbook — Craft & Contour

This handbook governs how any AI assistant (Claude Code or otherwise) works on this repository. It operationalizes `craft-contour/CLAUDE.md` and the [SRS](SRS.md). If this handbook and `CLAUDE.md` ever conflict, `CLAUDE.md` wins — this document exists to make its rules concrete, not to override them.

---

## 1. Purpose

`CLAUDE.md` states principles ("simplicity", "one feature at a time"). This handbook states the mechanics: which branch, which files, what a finished feature looks like, and what the AI must never do.

---

## 2. Golden Rules (non-negotiable)

1. **One feature at a time.** Never generate the whole app in one pass. See [§5 Development Process](#5-development-process-per-feature).
2. **Never rewrite unrelated files.** Patch only what the task requires.
3. **No placeholder code.** No `// TODO`, no stub functions pretending to be done.
4. **Ask when unclear.** One concise clarification question — never guess on ambiguous requirements (see `CLAUDE.md` § When Unsure).
5. **Follow the fixed stack.** Next.js/TS/Tailwind (web), Flutter (mobile), FastAPI/SQLAlchemy/Alembic (backend), PostgreSQL, JWT, React (admin). Do not introduce alternative frameworks or ORMs.
6. **Every schema change is a migration.** Never hand-edit the database.
7. **No secrets in code.** Environment variables only.
8. **Every endpoint validates input and enforces role checks server-side.**
9. **Never commit or push without being asked.** Git actions are user-initiated (see [§4](#4-git--branching-workflow)).
10. **Requirements traceability.** New functionality should map to an FR/BR/US id in the [SRS](SRS.md); if it doesn't exist yet, add it there first, then implement.

---

## 3. Repository Map

```
craft-contour/
├── docs/         ← SRS, this handbook, API/DB reference, brand guide
├── design/        ← design assets, tokens, mockups
├── backend/       ← FastAPI: routers, services, models, admin/api submodules
├── frontend/      ← Next.js storefront
├── mobile/        ← Flutter app (android/ios/lib)
├── admin/         ← React admin dashboard
├── database/      ← Alembic migrations, seed scripts
├── scripts/       ← one-off ops/dev scripts
└── .github/       ← CI workflows
```

Before writing code, identify: which feature, which files, which dependencies (per `CLAUDE.md` § Before Writing Code).

---

## 4. Git & Branching Workflow

```
main            ← production, protected, only merges from development
development     ← integration branch, always deployable to staging
feature/*       ← one branch per module, branched from development
```

Current feature branches (mapped to SRS modules): `feature/authentication`, `feature/products`, `feature/orders`, `feature/payment`, `feature/mobile`, `feature/admin`.

**Rules:**
- Branch names: `feature/<module>` for new modules, `fix/<short-description>` for bug fixes, `chore/<short-description>` for tooling/docs.
- Work happens on the feature branch; merge to `development` via PR when the feature meets its [Definition of Done](#52-definition-of-done).
- `development` merges to `main` only at a release checkpoint — never direct pushes to `main`.
- Never force-push a shared branch. Never rewrite `main` history.
- Never assume a commit was made — only commit when explicitly asked (`CLAUDE.md` § Git Rules).
- Commit messages: imperative mood, explain *why* over *what* (e.g. "Add stock revalidation at checkout to prevent overselling", not "Update orders.py").

---

## 5. Development Process Per Feature

### 5.1 Definition of Ready
A feature is ready to build when:
- Its FRs exist in the [SRS](SRS.md) with clear acceptance criteria.
- Affected tables are defined in [Database.md](Database.md) (or the AI proposes the addition first).
- Affected endpoints are defined in [API.md](API.md) (or proposed first).

### 5.2 Definition of Done
A feature is done when:
- Code implements the stated FRs and respects related BRs.
- Input validation + role enforcement present on every new/changed endpoint.
- Migration written and reversible (if schema changed).
- Tests cover the golden path and the BR/edge cases named in the SRS (see [§7 Testing](#7-testing-requirements)).
- No secrets, no placeholder code, no unrelated file changes.
- Docs updated if behavior diverges from SRS/API/DB docs (docs must stay accurate, not aspirational).

### 5.3 Phase Order
Matches `CLAUDE.md` § Development Order and [SRS Roadmap](Roadmap.md): Auth → Database → Admin → Products → Categories → Orders → Cart → Payments → Notifications → Appointments → Reviews → Analytics → AI Features. Don't build a later phase's feature before its dependencies exist (e.g. no Orders before Cart + Products).

---

## 6. Coding Standards

### 6.1 Python / FastAPI (`backend/`)
- PEP8, explicit type hints on all function signatures.
- Routers separated by module (`backend/orders/router.py`, not one giant `main.py`).
- Dependency injection for DB sessions, current user, role checks.
- Async endpoints where I/O-bound.
- Pydantic schemas for request/response — never return raw SQLAlchemy models.
- Business logic in a service layer, not in route handlers.

### 6.2 Next.js / TypeScript (`frontend/`)
- App Router, Server Components by default; Client Components only where interactivity requires it.
- Explicit typing, no `any`.
- Tailwind utility-first; no ad hoc inline styles unless dynamic.
- API calls go through a typed client matching [API.md](API.md) — no untyped `fetch` scattered through components.

### 6.3 React (`admin/`)
- Same TypeScript/Tailwind discipline as frontend.
- Data-table and form components reusable across modules (products, orders, customers share primitives).

### 6.4 Flutter (`mobile/`)
- Feature-first folder structure under `lib/`.
- Stateless widgets by default; Provider/Riverpod for state.
- Reusable widgets over duplicated layout code.

### 6.5 SQL / Migrations (`database/`)
- Normalize schema (see [Database.md](Database.md)); avoid duplicated data.
- Every FK indexed.
- Every migration has a working `downgrade()`.

---

## 7. Testing Requirements

| Layer | Requirement |
|---|---|
| Unit | Business logic (pricing, stock decrement, slot overlap check) covered in isolation |
| Integration | DB-touching service functions tested against a real test DB, not mocks |
| API | Each endpoint tested for success, validation failure, auth failure, and its specific BR edge case |
| UI | Critical flows (checkout, booking) covered with component/e2e tests |
| Manual QA | Golden path walked in a real browser/app before marking a feature done, per top-level `CLAUDE.md` UI testing rule |
| Security | Auth boundaries and role checks explicitly tested, not assumed |
| Performance | Endpoints touching orders/checkout/booking checked against [NFR targets](SRS.md#5-non-functional-requirements) before launch |

---

## 8. Security Checklist (apply per feature)

- [ ] All inputs validated (Pydantic/zod schemas), not trusted blindly.
- [ ] Role/ownership checked server-side (a customer cannot fetch another customer's order).
- [ ] Passwords/secrets never logged.
- [ ] Payment data never persisted directly — gateway tokens only (NFR-SEC-005).
- [ ] Webhook signatures verified before trusting payment state.
- [ ] New env vars documented (name + purpose), never committed with real values.

---

## 9. Response Format Contract

When implementing a feature, structure the response as:

1. **Objective** — one line, what this change does.
2. **Files Changed** — list, no full-file dumps unless the file is new.
3. **Code** — patches/diffs for existing files, full content only for new files.
4. **Next Step** — what naturally follows.

No unrelated commentary. No restating the request. No regenerating unchanged code.

---

## 10. Anti-Patterns — Never Do This

- Regenerating an entire file when only a function changed.
- Building multiple unrelated features in one response because "it's related."
- Adding auth providers, payment gateways, or ORMs not specified in the stack.
- Silently deviating from the SRS instead of flagging the conflict.
- Writing a migration that isn't reversible.
- Committing or pushing without being asked.
- Storing images or secrets in the repo.
- Guessing at ambiguous business rules instead of asking one clarifying question.

---

## 11. Environment & Secrets

- All config via environment variables (`.env` files, gitignored).
- Required variables documented in `backend/.env.example` and `frontend/.env.example` as each feature introduces them (create these files with the first feature that needs env config).
- Never commit `.env`, API keys, or database URLs.

---

## 12. Deployment Overview

Environments: `development` (auto-deploys from `development` branch to a dev environment), `staging` (pre-prod verification), `production` (deploys from `main` only, manual trigger or tag-based).
Backend ships as a Docker image. CI (`.github/workflows/`) runs lint + tests on every PR to `development`/`main`. Full detail once infra is chosen: [Deployment.md](Deployment.md).

---

## 13. How to Request Work From the AI (for the human operator)

Effective prompts name the module and reference the SRS, e.g.:
> "Implement FR-APPT-001 to FR-APPT-004 on `feature/authentication`... " — *(use the correct branch: appointments work belongs on a new `feature/appointments` branch once created)*
> "Add the `products` table migration per Database.md, then the GET/POST `/products` endpoints per API.md."

Vague prompts ("build the app") get a clarification question per [Golden Rule 4](#2-golden-rules-non-negotiable), not a sprawling multi-feature response.
