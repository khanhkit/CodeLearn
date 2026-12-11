# C Learning Catalog v3

1000 catalog records = 929 PDF source exercises + 71 original authored graduation components. Only source 1-30 and authored 930-1000 (101 tasks) have executed local reference verification. 899 source tasks remain semantic drafts. Full goal is NOT GREEN. No background 120-minute session is running.

Read autopilot_report.md and checkpoint.json first. graduation_930_1000.md is the parent/developer handbook. private/ contains trusted authored C references, spec.json, public/hidden practice fixtures, editable Mermaid source and AST node maps. source_evidence/ preserves earlier raw extraction and geometry. evidence/ contains actual current runs and retained failures. _build is intentionally not shipped.

Do not run untrusted learner code with these scripts. They are not a sandbox or web judge. Do not expose this ZIP, research_info.json or private/ to a browser. public_preview.json is a safe-field preview, not live publication.

Tested dependencies are recorded in requirements-tested.txt and evidence/environment.json. GCC 13.2.0 was actually used. No dependency installation or network access is performed by the scripts.

Rebuild only in a COPY, since authoring overwrites generated private assets:

    python tools/author_graduation.py
    python tools/normalize_source_batch.py
    python tools/verify_references.py normal
    python tools/verify_references.py ubsan
    python tools/verify_references.py asan
    python tools/test_checkers.py
    python tools/test_mutants.py
    python tools/test_small_domains.py
    python tools/validate_inputs.py
    python tools/build_flowcharts.py
    python tools/integrate_catalog.py

The asan mode explicitly sets detect_leaks=0 because LeakSanitizer is unsupported under the current ptrace environment. The failed initial attempt is preserved. This is not a leak-check pass. Mermaid sources are not rendered by build_flowcharts.py.

The delivered snapshot includes public_preview.json and per-record schema-validation results. integrate_catalog.py regenerates the core register/schema but not the narrative report, checkpoint, handbook or final snapshot hashes. Run tools/validate_catalog.py against the delivered snapshot to verify integrity; if rebuilding, regenerate the preview and final metadata before final validation. The integration output remains in_review/draft and never auto-publishes.

Schema shape tests use a temporary synthetic approval fixture only to test conditional rules; it is never persisted as actual content or real approval. Generated practice inputs are synthetic educational data, not real-world measurements.
