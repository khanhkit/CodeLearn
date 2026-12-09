# CodeLearn scope decision — no algorithm-diagram renderer

- Decision date: 2026-12-09 ICT.
- Authority: latest user-confirmed CodeLearn scope in the 2026-12-05 backend/sandbox/auth/catalogue handoff.
- Status: ACTIVE; supersedes all earlier Memmaid/algorithm-diagram requirements.

## Decision

- Drop Memmaid entirely. Do not investigate, install, integrate, prototype, or maintain an adapter for it.
- Do not substitute Mermaid, Maid, or any other diagram package.
- Algorithm-diagram generation/rendering is out of scope for the POC and current product roadmap.
- AI hints and feedback are text-only, rendered through the existing safe Markdown renderer.
- No diagram payload, GraphIR contract, renderer panel, diagram-related dependency, or diagram-specific acceptance gate is required.
- Runtime trace/debugger is a separate deferred capability and is not part of this decision or the POC.

## Documentation precedence

This decision supersedes older Memmaid-related planning in:
- 2026-12-04-public-self-learning-mvp-requirements.md
- 2026-12-04-public-self-learning-scope-decision.md
- 2026-12-04-self-learning-roadmap-and-gates.md
- 2026-12-04-mvp-implementation-backlog.md
- 2026-12-04-research-dossier.md
- 2026-12-04-memmaid-integration-identity.md
- older POC reuse and visualization research

Those files remain historical research records; their old Memmaid tasks/statuses must not be treated as active work. The active backlog now has no diagram dependency gate or renderer task. The POC README and architecture state Markdown-only hints.

## Acceptance

- No Memmaid/Mermaid/Maid/diagram dependency is present in the POC package manifest.
- AI hint/feedback UI uses safe Markdown only.
- No algorithm diagram is generated, rendered, stored or published.
- Future scope changes require an explicit new user decision.
35