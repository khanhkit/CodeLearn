# C Toolchain and Language-Version Decision

- Date: 2026-12-04 ICT
- Status: PROVISIONAL RECOMMENDATION; no compiler installed or tested in the KitMCP workspace
- Product language: C-first; C++ is not part of the initial track

## 1. Recommendation

Use **ISO C17** as the initial C track baseline and pin one exact GCC toolchain image/version for every compile and grading job. Always pass `-std=c17` explicitly; never depend on a compiler's default dialect. A suitable learner compile profile to validate in the future runner is:

```bash
gcc -std=c17 -Wall -Wextra -Wpedantic -O0 -g main.c -o /tmp/program
```

Treat warnings as visible teaching feedback, not automatic rejection in the first iteration. The platform should make compile status and diagnostics explicit. Use a separate, pinned optimized profile (for example `-O2`) only for controlled performance exercises; do not compare its timing with debug-profile runs.

This is a proposal until the supplied corpus's first 30 candidate problems and reference solutions have been reviewed and the exact compiler image has passed runner tests.

## 2. Why C17 is the first baseline

- GCC documents C17 as ISO/IEC 9899:2018 and says it adds defect corrections/clarifications to C11 rather than major new language features. It is explicitly selectable with `-std=c17`.
- GCC 15 and later default to C23 mode; the GCC status page identifies C23 as ISO/IEC 9899:2024. Therefore a floating compiler default can silently change behavior over time. Set the standard explicitly.
- Clang supports `-std=c17`; its C language-status page separately documents C23 feature support. Clang 18+ accepts `-std=c23`, but the C23 feature table still has features marked partial/unknown/no. C17 is a less surprising cross-toolchain teaching baseline for this beginner platform.
- This does not mean C23 is unsuitable. It means C23 features are not needed for the first C learning path and should be introduced only with an explicit course/toolchain version decision.

## 3. Candidate compiler flags

| Purpose | Profile | Notes |
|---|---|---|
| Beginner compile/run | `-std=c17 -Wall -Wextra -Wpedantic -O0 -g` | Warnings visible; not fatal by default |
| Reference/test build | same C17 profile; sanitizer variant in a separate test run | Do not change the learner's language dialect silently |
| Performance comparison | pinned `-std=c17 -O2` profile | Separate workload and result namespace; repeat and report median/spread |
| Strict conformance audit | C17 plus `-pedantic-errors` | Optional QA profile, not necessarily the first novice-facing profile |

No network, user-supplied compiler flags, arbitrary linker flags, environment variables or shell arguments should be accepted from learner submissions. Toolchain and flags are server-owned versioned configuration.

## 4. Corpus implications

The supplied PDF is mixed/unknown, not a verified C-only exercise bank. Twelve items explicitly require C++ operator overloading: 491–492, 501–504 and 516–521. Preserve them in the source corpus but exclude them from the C17 track unless a separate C adaptation is authored and reviewed. The remaining 917 tasks are not yet individually proven C-compatible. See `2026-12-04-corpus-language-audit.md`.

A task's language is a field of `ProblemVersion`, not an assumption inherited from a chapter. A later C++ track would need its own standard, toolchain image, curriculum and isolation/test profile.

## 5. Runner requirements

- Pin compiler image by immutable digest and record compiler version, standard and flags in each result.
- Build in a clean per-job workspace with only the learner's declared source files and approved headers.
- Keep compiler and execution phases separately bounded; kill the full process tree at timeout.
- Cap output, file size, temporary disk, memory, processes/threads and wall/CPU time.
- No outbound network, secrets, host paths, Docker socket or cross-job workspace access.
- Normalize compiler diagnostics without fabricating line/column information.
- Preserve stderr/stdout separately; truncate deterministically and clearly report truncation.
- Validate the exact compiler in a disposable environment; do not install or run it in the current nearly-full KitControl workspace.

## 6. Evidence and sources

- GCC, C Standards Support: https://gcc.gnu.org/projects/c-status.html — C23 default since GCC 15; explicit `-std=c17` and `-std=c23` support; C17/C11 relationship.
- GCC, Standards: https://gcc.gnu.org/onlinedocs/gcc/Standards.html — ISO standard identities, C17 and C23 modes.
- Clang, C Language Status: https://clang.llvm.org/c_status.html — supported C modes and C23 feature status.
- Clang Command Guide: https://clang.llvm.org/docs/CommandGuide/clang.html — supported `-std=` values including C17/C23.

## 7. Validation still required

No `gcc`, `clang` or Docker CLI is installed in the current KitMCP coding workspace, so no compile or compatibility test was performed. Once the user's container/environment is ready, verify:

1. exact compiler version and image digest;
2. C17 strict-mode hello-world and stdin/stdout behavior;
3. warnings and error line/column mapping;
4. integer overflow and undefined-behavior tests in QA-only sanitizer profiles;
5. output and resource caps under one active job;
6. deterministic results across repeated identical submissions.

Do not use this research note as evidence that execution isolation or runtime is operational.


## POC content-language cross-check — 2026-12-04

The recovered POC v3 issue code flags 11 operator-overload items but misses item 502. Direct source-page review confirms 502 is `operator -` for two polynomials. Keep the current 12-item C++ exclusion list; the raw POC metadata is not authoritative for this language classification. See `poc-reuse/POC-REUSE-AUDIT.md`. Archived reference/test evidence was compiled under C11/GCC13.2.0; it must be rebuilt for the proposed C17 profile before its results are reused as current toolchain evidence.
