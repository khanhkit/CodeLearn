# Visualization Fit-Gap — Mermaid, Programiz, Python Tutor and Debugger UX

- Research date: 2026-12-04 ICT
- Status: RESEARCH / DESIGN RECOMMENDATION; no integration implemented
- Scope: Classroom C programming, conceptual algorithm explanation and execution-state visualization
- Principle: never present an AI-generated conceptual diagram as if it were a real execution trace.

## Current correction — 2026-12-04

The user-specified diagram library is **Memmaid**. Its exact public package/repository/API identity remains unresolved. The Mermaid analysis below is a historical candidate evaluation only; it is not evidence that Memmaid equals Mermaid and is not a selected dependency. Keep a renderer adapter and text fallback; do not install or substitute Mermaid without confirming the package identity.

## 1. Historical renderer benchmark (not a current selection)

Use three separate visualization layers:

1. **Conceptual algorithm diagrams — Mermaid.js.** AI can propose a flowchart/state diagram from requirements and the current hint level. This shows a possible algorithm, not the actual execution of the student's source.
2. **Execution trace — Python Tutor C visualizer.** A real server-side C execution is traced step by step, showing call stack, variables, pointers, heap, memory addresses and output. This is actual execution evidence, not an LLM simulation. Its documented embed/link format makes it a credible copy-first candidate for small single-file examples.
3. **Interactive debugger — OnlineGDB-style breakpoint debugger.** Breakpoints, step-over/into/out, watch variables, call stack and interactive stdin are a distinct debugging workflow. Keep it a later capability, not part of the first MVP.

**MVP recommendation:** implement no custom execution visualizer. Use Mermaid for a small number of teacher-approved conceptual hints. Evaluate Python Tutor via opt-in external link/iframe for short, self-contained C17 examples only after privacy/data-transfer review. Use Programiz as an interaction benchmark or optional external learning destination, not as an assumed embeddable dependency. Revisit an owned trace engine only if the classroom pilot demonstrates a clear limitation.

## 2. Why the three layers must remain separate

| Learner question | Correct tool type | Output represents | Not a replacement for |
|---|---|---|---|
| “What algorithm should I use?” | Mermaid flowchart / state diagram | Conceptual plan and branches | Actual execution |
| “What happens to this pointer/variable when this statement runs?” | Instrumented C execution trace | Real runtime state at a particular step | Algorithm design |
| “Why does this line fail and how can I inspect the program?” | Interactive debugger | Breakpoint-driven program state and diagnostics | Guided conceptual explanation |

An AI-created flowchart can be pedagogically wrong even if Mermaid renders it perfectly. A code trace can be mechanically accurate while the algorithm is wrong or does not solve the problem. A debugger can show state without explaining the underlying concept. Keep provenance visible: AI-proposed diagram, actual execution trace, or debugger session.

## 3. Mermaid.js — conceptual diagram renderer

### 3.1 Fit

Mermaid uses a Markdown-inspired textual syntax to generate SVG diagrams. The current official docs page reports v12.4.1 and lists flowchart, sequence, state, mindmap, class, ER and other diagram types. The published npm package is MIT-licensed. Mermaid can be used as a browser dependency or through its API; no separate charting platform is needed for ordinary conceptual hints.

Best fit:
- flowcharts for input → validation → processing → output;
- branch/loop diagrams for if, switch, for, while and do-while;
- function call/decomposition diagrams;
- state diagrams for a finite-state problem;
- optional mindmap of prerequisites or problem decomposition.

### 3.2 Security requirements

AI and student-authored diagrams are untrusted text. Mermaid's official documentation states:
- securityLevel strict is the default; HTML tags in text are encoded and click functionality is disabled;
- loose and antiscript allow HTML labels/clicks;
- sandbox renders inside a sandboxed iframe but may disable some interactive behavior;
- secure configuration keys are protected from graph directives overriding them;
- default maxTextSize is 50,000 and maxEdges is 500;
- Mermaid recommends staying current with releases and dependencies.

Recommended application policy (these are stricter product limits, not Mermaid defaults):
1. Pin an exact reviewed Mermaid version and update it through a scheduled security review.
2. Force securityLevel strict; never clear it for AI/student diagrams.
3. Keep securityLevel, startOnLoad, secure, maxTextSize, maxEdges and error settings in trusted initialization, not model output.
4. Reject Mermaid directives/init blocks, frontmatter, HTML, click callbacks, arbitrary links, external images and unsupported diagram types before render.
5. Allow only flowchart and stateDiagram in MVP; add diagram types only when a teaching need is demonstrated.
6. Start with application caps around 8 KB source, 40 nodes and 60 edges; enforce render time and memory limits. Adjust after usability tests.
7. Parse and validate in a restricted renderer, then render using the pinned client. Do not assume parsing alone is a security boundary.
8. Bound node label length, diagram dimensions and generated SVG size; fail closed to readable text when invalid/oversized.
9. Treat model output as a proposal. Check that every branch has a label, loops have termination, I/O matches the statement and the diagram does not reveal forbidden hint content.

The application should render only; it should not execute code or accept diagram-provided script actions.

### 3.3 Hint-depth interaction

A Mermaid flowchart can reveal the complete algorithm, so it is not automatically a low-level hint. Reuse the progressive hint ladder:
- H0/H1: no full diagram; clarify the problem or ask a concept question.
- H2: show only a small decision/loop fragment, if policy permits.
- H3: show an incomplete flowchart or one subproblem.
- H4: show a complete high-level flowchart with implementation details omitted.
- H5/H6: pseudocode/full solution only where teacher policy permits.

Persist the exact diagram source/version and hint level. Validate semantic consistency between diagram, tutor text and problem contract.

## 4. Programiz C Online Compiler / Visualizer

### 4.1 What is verified

Programiz's C Online Compiler page exposes a code editor, output/shell tabs and a Visualize feature with Diagram and Code views. Its own description says learners can step line by line and watch variables, function calls and output change; it identifies loops, recursion and bug-finding as use cases.

The visible page also warns that invoking Visualize replaces the code in the editor. That matters for an educational workspace: students must not lose the source they are editing when they enter a teaching visualization.

### 4.2 Fit and limitations

Use Programiz as a reference for:
- integrated editor → visualize action;
- diagram/code switching;
- first-use explanation and sample programs;
- keeping output separate from source editing.

Do not assume a supported public SDK/API or iframe contract for embedding its visualizer into a third-party platform. No public embedding/API contract was confirmed in this review. Treat it as an external product benchmark/link-out until a vendor-supported integration route is confirmed. If used as an external destination, warn students that their code leaves the classroom platform and do not pass private/graded work without institutional approval.

## 5. Python Tutor C/C++ — execution-trace candidate

### 5.1 Current capability

Python Tutor's new AI/tool-builder guide documents a direct-link format and iframe embed:
- visualize.html for a normal link;
- iframe-embed.html for an iframe;
- a fragment containing encoded code, mode=display and language py=c;
- optional rawInputLstJSON for stdin and curInstr for initial step.

The current guide says it executes C using GCC 9.3.0 with C17 + GNU extensions, records each execution step, allows stepping forward and backward, and displays stack frames, heap objects, references and printed output. Its C/C++ teaching article describes Valgrind-based memory-safe runtime traversal for pointers, uninitialized memory and data-structure visualization. The 18 November 2026 update adds C keyboard input using scanf, fgets and getchar, and improvements to function return values, pointers, linked-list typedef nodes, static locals and overflow visualization.

This is unusually close to the requested C trace feature and is worth trying before creating a custom visualizer.

### 5.2 Constraints

The tool-builder guide asks users to keep programs around 2,000 source characters and the full URL under 5,600 characters. It reports a C/C++ cap of roughly 300 execution steps. It explicitly excludes multi-file projects, package/library installation beyond supported environments, and file/network I/O. The older unsupported-features page still lists legacy limitations such as old GCC/C versions and unsupported stdin/function-return features; these conflict with the November 2026 update. Therefore the newer 2026 guide is the better current reference, but a small regression test against the live service is still required before relying on edge behavior.

It is designed for self-contained “blackboard-sized” code, not arbitrary real-world program debugging. Its maintainers state the public service is provided as-is, without uptime guarantees or on-call technical support. It is a free external service; no institutional SLA, data-residency or contractual processor arrangement was confirmed in the reviewed material.

### 5.3 Privacy and external execution

The source code is supplied to the external service so that the server can execute and trace it. The fact that code is embedded in a URL fragment does not make it private from the visualizer: the browser-side app reads it and submits it for remote execution. A third-party iframe also exposes the learner's browser to a third-party origin.

Therefore:
- use only with explicit, informed student/teacher choice;
- default to synthetic/demo code or non-sensitive practice snippets;
- do not auto-send graded submissions, hidden tests, private course materials, names, IDs or confidential source;
- confirm vendor terms, privacy policy, data retention, region, logging and institutional authorization before any school integration;
- offer a copy-code-and-open-trace link as an opt-in external tool if policy allows;
- do not build a product dependency on the free service until reliability/terms are accepted.

### 5.4 Best pilot exercises

Use small independent examples that teach one runtime concept:
- scalar and local-variable mutation;
- loop counter and boundary condition;
- function parameters and return value;
- recursion stack;
- array indexing and out-of-bounds behavior;
- pointer aliasing and mutation;
- stack vs heap allocation;
- singly linked-list traversal;
- scanf / fgets / getchar input.

Do not send multi-file assignments, real exam submissions, file I/O tasks, network tasks or long-running loops.

## 6. OnlineGDB / debugger reference

OnlineGDB provides the conventional IDE debugger experience: editor, compile/run, stdin, breakpoints, step over/into/out, stack frames and interactive console. This is useful for the later interactive debugging layer but materially more involved than a conceptual diagram or recorded trace:
- breakpoint state and code mapping;
- debugger process lifecycle and isolation;
- per-user sessions and cancellation;
- terminal input and asynchronous events;
- multi-file project support and persistent session storage;
- reliable teardown and resource controls.

Do not confuse a step-by-step execution visualizer with a debugger. Python Tutor records a trace; a debugger changes execution interactively under user control. Keep full debugger as a later phase unless the first classroom pilot explicitly requires it.

## 7. Recommended product architecture boundary

No custom trace engine is selected. If needed later, define a provider-neutral trace model rather than binding the product to one vendor:

- TraceSession: source snapshot hash, language standard/compiler profile, input fixture, trace-tool version and privacy consent.
- TraceStep: step index, source line, event type and output delta.
- VariableSnapshot: scope/frame, name, type, value summary and visibility.
- MemoryRegion: abstract stack/heap/static region and stable object IDs.
- ReferenceEdge: pointer/reference relation between object IDs.
- ExecutionEvent: call, return, assignment, allocation, deallocation, branch, output, exception/signal.
- Limit metadata: captured step count, truncation reason and unsupported feature reason.

Do not persist raw memory addresses as canonical cross-run identities. They are run-specific; prefer stable trace-local object IDs and show raw addresses only where an explicit C teaching goal requires them.

Trace correctness gate:
- the trace comes from an instrumented/executed runtime, not an LLM;
- every step maps to a source snapshot and line;
- trace output agrees with the execution result for the supported program;
- unsupported constructs are explicitly reported, not silently approximated;
- source, compiler, tool and trace versions are retained.

## 8. Recommendation and scope

### MVP
- Mermaid v12.x renderer for AI-proposed conceptual flowcharts, strict security config and small size/type allowlist.
- No actual execution trace engine.
- Link out to Python Tutor only on explicit opt-in with privacy warning and supported C subset.
- Programiz as design reference / optional separate learning destination, not a dependency.
- Keep all graded execution in the selected classroom judge/PrairieLearn path.

### Next phase
- Run a small visualizer comparison with 10–12 C examples covering loops, functions, recursion, arrays, pointers, heap and stdin.
- Evaluate Python Tutor in both standalone and iframe mode with representative desktop/mobile browsers and accessibility.
- Evaluate whether a provider agreement/data-protection basis is acceptable for student code leaving the platform.
- Compare trace usefulness and coverage against learning outcomes; record unsupported features.

### Later / only if evidence justifies
- Dedicated trace service using a suitable instrumentation/tracing engine.
- Interactive debugger integration.
- Multi-file execution traces.
- Deep integration with editor stepping/highlighting and teacher annotations.

## 9. Sources reviewed

### Mermaid.js
- [Official docs / current version / diagram syntax / API use](https://mermaid.js.org/config/usage.html) — page reported v12.4.1 at research time.
- [Security guidance](https://mermaid.js.org/community/security.html) — dependency updates and DOMPurify baseline.
- [Configuration schema](https://mermaid.js.org/config/schema-docs/config.html) — securityLevel, secure keys, maxTextSize (default 50,000) and maxEdges (default 500).
- [Official npm package](https://www.npmjs.com/package/mermaid) — MIT license, version 12.4.1 observed 2026-12-04.

### Programiz
- [C Online Compiler and Code Visualizer](https://www.programiz.com/c-programming/online-compiler/) — editor, run/output/shell and line-by-line variable/function/output visualization; Visualize replaces editor source.

### Python Tutor
- [C/C++ Visualizer for teachers](https://pythontutor.com/articles/c-cpp-visualizer.html) — stack/heap/pointer/memory visualizations using Valgrind.
- [C/C++ visualizer new features (18 November 2026)](https://pythontutor.com/articles/c-cpp-visualizer-new-features-2026.html) — input, return values, pointers, linked-list typedefs and remaining limits.
- [Linking to Python Tutor: AI assistants/tool builders](https://pythontutor.com/for-ai-assistants.html) — direct URL format, iframe embed, C17/GCC 9.3.0, limits and no multi-file/file/network I/O.
- [Unsupported features / as-is service limitations](https://github.com/pythontutor-dev/pythontutor/blob/master/unsupported-features.md) — service-level guarantees and remaining/legacy limitations; reconcile old details against newer 2026 guide.

### Debugger benchmark
- [OnlineGDB IDE guide](https://docs.onlinegdb.com/IDE/) — editor, debugging workflow, breakpoints and execution controls.

---
This report records a research assessment only. No Mermaid dependency was installed, no iframe was embedded, no student source code was sent to Python Tutor or Programiz, and no visualizer or debugger was built.

---

## Current product scope — 2026-12-04

Current product is a public self-learning platform for beginners aged 12–20. Keep Memmaid conceptual diagrams (library identity pending), execution traces and debugger as distinct capabilities. The prior classroom/privacy and teacher-approved hint workflow is historical; external code transfer requires child-appropriate notice/consent and jurisdiction review.
