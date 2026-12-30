# Public Service Threat Model — Self-Learning Code Practice Platform

- Date: 2026-12-04
- Status: DESIGN REVIEW ONLY; no implementation or deployment
- Scope: Public users, one administrator, browser-based C practice and optional AI
- Canonical product scope: `2026-12-04-public-self-learning-scope-decision.md`

## 1. Security posture

The most dangerous boundary is not the web UI; it is execution of arbitrary user-controlled code and the cost/resource surface exposed by a public endpoint. Treat every source file, stdin, filename, compiler diagnostic, user prompt, imported exercise and model response as untrusted input.

The application host and canonical database must never share a privilege boundary with the compiler sandbox. A successful sandbox escape must not expose user data, admin credentials, source corpus, AI provider keys or control-plane access.

## 2. Threat register

| Threat | Example | Impact | Required control before public launch |
|---|---|---|---|
| Sandbox escape | Malicious C source exploits compiler/runtime/kernel | Host compromise, data theft | Dedicated disposable worker VM/pool; minimal secrets; hardened isolation; patching; security testing |
| Resource exhaustion | Infinite loops, fork/process storm, memory/disk/output flood | Service outage and cost | Hard CPU/wall/memory/process/file/output caps; cancellation; per-job cleanup; concurrency quotas |
| Anonymous abuse | Bot submits high-volume compile jobs | Compute cost, denial of service | Rate limits, quotas, abuse scoring, queue admission, optional challenge/registration gate |
| Account abuse | Signup spam, credential stuffing, account takeover | Compute abuse and personal-data access | Email verification where justified, throttling, secure session lifecycle, MFA for admin |
| Hidden-test leakage | API returns hidden input/output or reference solution | Grading bypass, content theft | Keep hidden data server-side; only return safe aggregate failure details; separate storage/permissions |
| Cross-user data access | Guessable IDs or authorization bug exposes code/history | Privacy breach | Object-level authorization; opaque IDs; tenant isolation tests even without tenants; audit sensitive access |
| AI prompt injection | Problem text/source comments instruct model to reveal secrets or hidden tests | Secret/data leakage, unsafe feedback | Treat all user/content text as untrusted; no secrets in model context; strict tool allowlist; output validation |
| AI cost runaway | Repeated hints or huge source/context | Unexpected bills | Per-user and global budgets; request/token caps; caching; model routing; hard kill switch |
| AI hallucinated grading | Model marks correct code wrong or invents defects | Learner harm, loss of trust | Keep correctness deterministic; AI critique advisory, evidence-linked and contestable |
| Content poisoning | Malicious or inaccurate community-submitted exercise | Bad learning content, code execution risk | No public user-generated content at launch; admin review and immutable publishing |
| Admin compromise | Stolen sole-admin credentials | Full service compromise | MFA/passkey, separate admin origin/session, least privilege, audit log, recovery plan |
| Data retention failure | Indefinite source/AI conversation storage | Privacy/legal risk | Purpose-specific retention, export/deletion workflow, backups lifecycle and processor inventory |
| Supply-chain compromise | Compromised compiler image/package/dependency | Sandbox or platform compromise | Pinned images/toolchains, SBOM, signed provenance where available, patch cadence and rollback |
| Availability dependency | External trace/AI service outage | Broken learning flow, data exposure | Optional integrations, graceful fallback, explicit consent before code leaves platform |

## 3. Execution control-plane / data-plane split

Control plane (trusted):
- authentication and authorization;
- exercise catalogue and versioned test definitions;
- quota/admission policy;
- source snapshot metadata;
- job lifecycle and result normalization;
- admin controls and audit records.

Execution data plane (untrusted):
- compiler and runtime process;
- source files and stdin;
- temporary filesystem;
- stdout/stderr and diagnostics;
- sandbox resource consumption.

Rules:
1. The browser never calls Judge0/Piston directly and never chooses privileged runtime settings.
2. API accepts a bounded source snapshot and server-owned execution profile ID, not arbitrary shell commands or resource overrides.
3. Each job receives an isolated temporary workspace and no application/database credentials.
4. Disable network egress at both sandbox and infrastructure layers unless a future exercise explicitly requires it (not MVP).
5. Hidden tests and reference solutions are injected only inside trusted test execution and never copied to public artifacts/logs.
6. Bound every output field and sanitize terminal/control sequences before display.
7. Jobs are idempotent, cancellable, time-limited and cleaned even after worker crash/restart.
8. Persist compiler image, toolchain version, execution policy and source hash for reproducibility.

## 4. Public quota model (initial hypothesis)

Use multiple independent limits rather than one global rate limit:
- anonymous session: very small daily run budget, low concurrency and short runtime;
- registered learner: modest per-minute and daily run budget, one or few concurrent jobs;
- AI hint: separate per-user daily quota and token cap;
- global: maximum queue depth, worker concurrency, CPU/memory budget and spend ceiling;
- admin: emergency pause for compile, AI, signup or anonymous execution independently.

The exact numbers must come from a cost/load benchmark. Do not publish numeric quotas until measured. A quota denial should explain when the user can retry and preserve their code locally/server-side without silently dropping it.

## 5. Privacy-by-design defaults

- Store source snapshots only when needed for history, submissions, support or learning evidence; clearly communicate retention.
- Do not collect raw keypresses, clipboard contents, unrelated tabs/apps, screen recordings, webcam or device location.
- Do not send source code to an external trace/AI provider by default. Show the data boundary and obtain meaningful opt-in where required.
- Keep learning analytics explainable and private to the learner; use aggregate operational metrics for the admin.
- Do not expose private learner profiles, source code or hint history to other users.
- Design account export and deletion before public signup, including AI provider, log, backup and derived-profile implications.
- Determine intended age range and launch jurisdictions before choosing consent, identity, retention and hosting controls. If minors are in scope, conduct a separate child-safety/privacy review before launch.

## 6. Admin single-operator risks

A single administrator is a product constraint, not permission to use an unprotected superuser account.
- Require strong MFA/passkey and short-lived admin sessions.
- Separate admin UI/API from learner endpoints and use explicit reauthentication for destructive actions.
- Record content publication, test changes, account actions, policy changes and data exports/deletions.
- Provide backup/restore and account recovery that do not depend on a single active browser session.
- Do not add staff roles or complex RBAC in MVP; keep a clean path to emergency break-glass recovery.

## 7. Abuse response and operations

Minimum runbooks before public beta:
- pause new jobs / drain queue;
- disable anonymous execution;
- disable AI calls and enforce a spend stop;
- quarantine a compromised worker image;
- revoke exposed provider credentials;
- preserve minimal incident evidence without collecting unrelated user data;
- notify affected users if required;
- restore service from known-good images and backups.

Operational dashboards should emphasize queue wait, execution duration, timeouts, resource-limit hits, worker crashes, per-account usage, anonymous abuse, AI spend, error rates and sandbox health. Do not build device-level surveillance or a hidden learner risk score.

## 8. Release gates

Before public beta:
- threat model reviewed against the actual deployment topology;
- sandbox tested with hostile C workloads and concurrency stress;
- no outbound network from jobs;
- no secrets accessible to jobs;
- output, disk, memory, process and wall limits enforced;
- hidden-test and cross-user isolation tests pass;
- rate limits and global spend/compute kill switches verified;
- admin MFA, backup and incident runbooks tested;
- privacy notice, retention, export and deletion behavior verified;
- age range, launch countries and data region decided;
- AI and external trace features disabled until provider/data review passes.

No public beta should be justified by “containerized” or “uses Isolate” alone. Security assurance requires testing the actual host kernel, runtime image, network and operational controls.

---

## Scope update — 2026-12-04

The intended learner age is 12–20, so child/minor privacy and safeguarding are release gates. Competitive ranking is retained but must be pseudonymous and opt-out; public profiles must not reveal real name, exact age, school, location, source code or private learning evidence. The sole admin may inspect and manage all learner records through a private MFA-protected and audited interface. See `2026-12-04-deployment-ranking-child-safety.md` for current design and jurisdiction research.

The initial deployment hypothesis is one container capped at 1 CPU core and a user-selected RAM limit, initially one learner. Use one bounded execution queue and one active job; do not claim load balancing creates CPU capacity. A plain Docker container is not sufficient isolation for hostile C programs. Do not mount the Docker socket into the app. If per-job isolation cannot be demonstrated, keep public code execution disabled until a safer worker boundary exists.
