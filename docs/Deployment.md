# Deployment

## Environments
| Environment | Source | Purpose |
|---|---|---|
| Development | `development` branch, auto-deploy | integration testing |
| Staging | tagged builds from `development` | pre-prod verification, matches prod config |
| Production | `main` branch only, manual/tag-triggered | live |

## Pipeline
- CI runs on every PR to `development`/`main` via `.github/workflows/`: lint, type-check, test suite.
- Backend ships as a Docker image; same image promoted dev → staging → prod (no environment-specific rebuilds).
- Database migrations (`database/`) run as an explicit deploy step, before the new app version receives traffic.

## Environment Variables
Per [AI Handbook §11](AI_DEVELOPMENT_HANDBOOK.md#11-environment--secrets): no secrets in code, `.env.example` documents required variables per app (`backend/`, `frontend/`).

## Monitoring & Backups
- Uptime/error monitoring on the backend and both frontend apps (provider TBD).
- PostgreSQL: automated daily backups with a tested restore procedure ([NFR-AVAIL-002](SRS.md#5-non-functional-requirements)).
- Structured logging on the backend; no PII or secrets in logs.

## Open Items
- Cloud hosting provider not yet selected.
- Monitoring/alerting stack not yet selected.
- These are infra decisions, not blocking Phase 1–4 development work — track against [Roadmap](Roadmap.md) Phase 1.
