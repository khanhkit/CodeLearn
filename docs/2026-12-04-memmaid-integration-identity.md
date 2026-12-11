# Memmaid Diagram Integration — Identity and Safety Decision

- Date: 2026-12-04 ICT
- Status: USER-REQUIRED CAPABILITY / LIBRARY IDENTITY UNRESOLVED
- User intent: AI may show an algorithm diagram to a learner when a hint benefits from a visual explanation.

## Decision

Use the name **Memmaid** as supplied by the user. Do not reinterpret it as an AI memory service, and do not silently substitute Mermaid.js. Earlier project notes that asserted “Memmaid means Mermaid” are superseded by this record.

A public search for the exact `Memmaid` name did not identify an authoritative package/repository with enough confidence to bind a dependency. The official Mermaid documentation independently describes Mermaid as a JavaScript tool that renders Markdown-based text definitions into diagrams; that establishes Mermaid's capability, not that it is the user's Memmaid library. See https://mermaid.js.org/config/usage and https://mermaid.js.org/landing/.

## Integration boundary

Keep an application-owned `DiagramProvider` contract so the platform does not couple AI hint logic to an unverified third-party package. The model produces a small structured graph representation; a provider adapter converts it to the Memmaid API once its exact source/version/API is identified. A renderer-independent plain-text explanation is always available as fallback.

For an initial conceptual flowchart, the payload needs only:
- node IDs and plain-text labels;
- directed edge source/target IDs and optional plain-text labels;
- a bounded diagram type;
- the hint level and the problem version that justify showing it;
- model/prompt provenance and a safety-validation result.

Never allow the AI to return arbitrary HTML, SVG, JavaScript, external URLs, event handlers or free-form renderer directives. Validate size, node/edge count, IDs, references and supported types before handing data to any renderer. A diagram is conceptual guidance, not a runtime trace and not proof of correctness.

## Current product requirements

- Memmaid diagram is optional; it must not be generated for every hint.
- A diagram must not reveal a complete solution when the requested hint level is intentionally shallow.
- Only show a diagram when its learning value exceeds the cognitive load of the visual.
- Preserve a text-only hint if the library is unavailable, disabled or rejects a payload.
- Keep actual execution trace (variables/stack/heap/pointers) and interactive debugger as separate features.
- Do not install or pin a diagram package until the exact repository/package supplied by the user or independently verified.

## Research note

Mermaid is a credible separate candidate if the user later confirms it was intended: its official guide identifies flowcharts and other diagram types, and its usage documentation describes text-definition rendering. But it is not currently selected. No dependency was installed and no diagram was rendered.


## POC graph-node-map evidence — 2026-12-04

The recovered CLAB POC has **417** `flowchart_nodes.json` documents alongside 417 reference C sources and 417 `.mmd` flowchart source files. The node maps are more valuable for a future Memmaid integration than the `.mmd` strings alone:

- Catalog v3 shape: `reference_sha256`, `semantics`, `nodes[]` (`id`, `kind`, `code`), `edges[]` (`from`, `to`, `label`) and `renderer_status`.
- Batch3.2–3.5 shape: `reference_sha256`, `semantics`, `functions[]`, each with function name and nodes/edges, plus `render_status`.
- The hash binds the graph to the exact trusted reference C file.
- Archived render state is `not_run`; structural AST/graph checks do not prove rendering, correctness of the teaching explanation or learner comprehension.
- Some semantics explicitly describe reference main control-flow with helper calls opaque. These diagrams are not actual learner execution traces.

Recommended adapter input is a renderer-neutral `GraphIR` that preserves reference hash, function/subgraph boundaries, node IDs/kinds, directed edges and labels. After the precise Memmaid package/API is confirmed, write a conversion/validation adapter; do not pass raw model output or unreviewed `.mmd` directly to a renderer.
