## Key Improvements
- Single source of truth via docs/
- Token optimization rules
- Never assume rules
- Architecture principles
- Minimal context loading
- Testing requirements
- Security and performance guidance
- Incremental development

### Project Source of Truth
Read only required docs:
- docs/AI_DEVELOPMENT_HANDBOOK.md — golden rules, git workflow, coding standards, security checklist, definition of done
- docs/SRS.md — requirements, business rules (§8), tech stack (§7.3), architecture (§7), UI (§4.1)
- docs/Database.md — schema
- docs/API.md — endpoint contracts
- docs/BrandGuide.md — brand/visual guidelines
- docs/Roadmap.md — phase order

### Rules
- Build one feature at a time.
- Never rewrite unchanged code.
- Prefer patches.
- Ask one clarification question if blocked.
- Keep responses concise.
- Update documentation only if impacted.
- Include validation, error handling and tests.
- Follow SOLID, DRY and Clean Architecture.
- Never invent requirements or technologies.
- Never modify production data directly; every schema change is a reversible migration.
- Never delete files unless explicitly instructed.
- No secrets in code — environment variables only.
- Never store images in the repository; use cloud storage.
