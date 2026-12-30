# CodeLearn autopilot continuation handoff — 2026-12-31

## Repository and GitHub state

- Repository: `khanhkit/CodeLearn`
- Branch: `poc/initial-implementation`
- Latest code-bearing commit validated by CI #245: `338d7c300572b722721173d1d32bf516373b7fbd`.
- Later commits, if any, update handoff/readiness documentation only; CI #245 validates the current code-bearing head.
- PR: [#1 — POC implementation](https://github.com/khanhkit/CodeLearn/pull/1), **OPEN / DRAFT**, base `main`.
- No merge was performed.
- Latest full CI: [run #245](https://github.com/khanhkit/CodeLearn/actions/runs/52823870767), **SUCCESS, 10/10 jobs**.

## Docker recovery and local runtime smoke

Docker MCP became reachable again through MCPHub Smart Routing. Work was performed against a fresh CodeLearn checkout at `/home/coder/MCP/CodeLearn`, outside KitControl.

Local image built:

- Tag: `codelearn:poc-0.7.0-20261231`
- Image ID: `sha256:5c3975170c5527d225c56af7eac629b7f34415b131d17b1585e6619a40bf7431`
- Size: 432,986,352 bytes.

A temporary internal Docker network and PostgreSQL 18.7 instance were used for runtime smoke:

- The repository bootstrap script created the PostgreSQL roles.
- The app connected as non-root `clab_app` and became healthy.
- `JUDGE0_EXECUTION_ENABLED=false`.
- No host ports were published.
- A separate temporary-database smoke also verified app restart and health recovery.
- All temporary CodeLearn containers, networks and test volumes were removed after verification. The local image and fresh checkout remain.

This was a local synthetic smoke only. The image was not pushed to a registry and is **not a release artifact**; rebuild and retest from the current head before any deployment.

## Independent security review

[KitCritic report](https://github.com/khanhkit/CodeLearn/blob/poc/initial-implementation/docs/security/2026-12-31-kitcritic-independent-review.md) reviewed exact source commit `e1b59042d7e4c8ce340f3570d3e832f3f2c79138`.

Disposition: **FAIL — REJECT FOR PRODUCTION EXECUTION**.

The report is source-level review evidence, not a target-host audit. The current branch contains follow-up changes below, so a fresh independent review of current head `a1f91abc1c8abb9c79c3d477f8fa794a717bcb76` is required before considering any security finding closed.

## Remediations added and verified in CI #229

1. **UID/GID range validation:** validate the complete configured Isolate UID/GID range, not only the first ID.
2. **Blocking security matrix:** removed `continue-on-error` from the Isolate x64/ARM64 matrix. Its failures now fail the workflow.
3. **Build provenance:** record pinned Isolate source commit, compiler, linker, make/tool package versions and binary SHA-256 evidence.
4. **Stale runner jobs:** active jobs older than the TTL are changed to fail-closed status `RUNNER_JOB_LEASE_EXPIRED`; terminal retention uses `updated_at`; all retained rows count toward the cap; a late worker result cannot overwrite an expired terminal state. Adapter state tests: **27/27 on x64 and 27/27 on ARM64**.
5. **Aggregate cgroup-v2 limits:** the Isolate slice is configured and verified on both architectures with:
   - `memory.max=3221225472` (3 GiB)
   - `memory.swap.max=0`
   - `pids.max=512`
   - `cpu.max=200000 100000` (200% CPU quota)
6. **Host egress filter:** a persistent systemd unit installs a dedicated nftables output rule dropping traffic from the complete sandbox UID range. The host-runner setup refuses to install packages or alter firewall state when nftables is absent; nftables must be preinstalled on a target host.
7. **`--share-net` bypass test:** on both x64 and ARM64, a sandbox process using `--share-net` attempted to connect to a live host loopback server. The nftables packet counter increased and the program reported `egress-blocked`. The Isolate smoke suite passed **20 checks per architecture**; the adapter HTTP contract passed **3/3**.

Run #245 also passed x64/ARM64 app and browser verification, CodeQL, official GCC 9.2.0 compatibility, encrypted backup/restore under the 3 GiB cgroup, and native ARM64 image/SBOM/Trivy/Compose checks. All 10 workflow jobs succeeded.

These are CI-host results. They do not certify a production host, production network policy or independent security boundary.

## Remaining blockers — deployment is still prohibited

- **P1 — Direct setuid CLI reachability:** the adapter account can still invoke the Isolate setuid CLI outside the adapter's fixed policy. A fixed-operation privileged broker or a stronger disposable VM/microVM execution boundary is still required.
- **P1 — Seccomp model:** upstream Isolate remains a denylist, not a minimal syscall allowlist. The residual kernel attack surface has not been independently accepted.
- **P2 — Box initialization / allocation:** the adapter can still initialize configured box IDs outside a broker-owned allocator; cross-process allocation and lease ownership need a single enforced authority.
- **P2 — Adapter transport:** the app-to-adapter HTTP token/bridge is CI evidence, not production mTLS or an equivalently protected Unix-socket identity boundary.
- **P2 — systemd hardening:** the production service account, mount permissions, cgroup delegation and network-address policy still require independent target-host review.
- **P2 — Network ingress:** CI verifies sandbox UID egress denial, including `--share-net`. Inbound filtering and the actual target-host firewall/cloud security-group policy remain unverified.
- **P2 — Database capacity:** a hard PostgreSQL storage/tablespace quota, operational monitoring and alerting remain open. The stale-job TTL/cap is not a hard storage quota.
- **Operations and product gates:** dedicated worker host, authenticated transport, target-host rehearsal, off-host backup/key custody/restore, rights/provenance and independent exercise review, privacy/safeguarding, age/consent, identity/recovery and remote Access controls remain open.

Keep `JUDGE0_EXECUTION_ENABLED=false`. Do not deploy a production worker, publish exercises, expose a Cloudflare tunnel/DNS route, push a release image, or merge PR #1 until the security and private-beta gates are independently signed off.

## WIP boundary

The checkout outside KitControl is a clean clone of the GitHub branch and is synchronized to the current head. It does **not** contain the older uncommitted local WIP from the excluded KitControl checkout. That old WIP was not accessed, staged or committed. No KitControl tools or paths were used for this continuation.

## Requested independent re-review of current head

Review target: `338d7c300572b722721173d1d32bf516373b7fbd`.

Read-only adversarial review; do not implement changes. Verify the remediation claims above and re-evaluate all still-open findings, especially:

1. Whether the nftables `meta skuid` output rule reliably blocks IPv4/IPv6 egress for all sandbox UIDs under direct `--share-net`, and what inbound exposure remains.
2. Whether the aggregate cgroup-v2 slice limits cover every Isolate box and all descendants, including direct CLI use.
3. Whether stale-job expiry and late-result fencing are race-safe across adapter restarts and concurrent instances.
4. Whether the complete UID/GID range validation and box allocator prevent collisions and cross-job interference.
5. Whether direct setuid CLI reachability, box initialization, seccomp denylist and systemd privilege boundaries remain production-rejecting.
6. Whether the build provenance evidence is sufficient to reproduce and verify the installed Isolate binaries.

Return PASS / PASS WITH CONDITIONS / FAIL with exact file:line evidence, severity, reproducible tests and an explicit production disposition. A green CI run alone is not security approval.
