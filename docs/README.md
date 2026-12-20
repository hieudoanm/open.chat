# Open Chat — Documentation

Normative product and engineering specification for Open Chat, a clean-room
team chat application.

| Document                                              | Contents                                   |
| ----------------------------------------------------- | ------------------------------------------ |
| [00 — Overview](00-overview.md)                       | Product summary, scope, current status     |
| [01 — Requirements](01-requirements.md)               | Functional and non-functional requirements |
| [02 — Features](02-features.md)                       | Feature inventory and user-facing behavior |
| [03 — User Stories](03-user-stories.md)               | Usage scenarios and acceptance criteria    |
| [04 — Architecture](04-architecture.md)               | Repo layout, data flow, key flows          |
| [05 — Data Model](05-data-model.md)                   | Domain types and seed data contracts       |
| [06 — API Specification](06-api-specification.md)     | Module surfaces and function contracts     |
| [07 — UI/UX Design](07-ui-ux-design.md)               | Routes, layout, components, themes         |
| [08 — Tech Stack](08-tech-stack.md)                   | Dependencies and tooling                   |
| [09 — Testing Strategy](09-testing-strategy.md)       | Unit, coverage, and smoke testing          |
| [10 — Implementation Plan](10-implementation-plan.md) | Done / in-progress / next checklist        |
| [11 — Deployment](11-deployment.md)                   | CI pipeline and GitHub Pages               |
| [12 — Operations](12-operations.md)                   | Commands, troubleshooting, conventions     |

## Status

The repository is scaffolded: `packages/landing` ships a working
single-workspace chat UI (channels, DMs, seeded history, composer), and
`crates/` provides a Rust backend — axum JSON API over SQLite seeded with
the same workspace. The frontend does not call the API yet; auth and
real-time sync are not implemented — see `10-implementation-plan.md` for
what is planned next.
