# Privacy, Telemetry & Academic Integrity Governance

- Research date: 2026-12-04 ICT
- Status: RESEARCH / COMPLIANCE TRIAGE; no telemetry or monitoring implemented
- Scope: Classroom C programming platform; student code, progress, AI hints, grading and possible integrity review
- Jurisdiction: NOT DECIDED. This report flags Vietnam and Singapore requirements for initial review because the exercise/content context is Vietnamese and the operator/user context may involve Singapore. The actual school, student ages, legal entity, hosting region, vendor locations and controller/processor roles are unknown.
- Legal note: This is a product risk register, not legal advice. Counsel must confirm the applicability of legislation, exemptions, implementing rules and school-specific policies before launch.

## 1. Executive decision

Do not implement raw keystroke capture, clipboard capture, device-wide surveillance, automatic cheating scores or emotion/attention monitoring.

The product can deliver useful learning and integrity evidence with a much narrower dataset:
- immutable submission snapshots and version hashes;
- compile/run/test outcomes and diagnostics;
- coarse task-local edit/revision events;
- hint level and post-hint independent transfer outcomes;
- explicit assignment lifecycle events;
- teacher-reviewed similarity/provenance evidence;
- restricted audit trail for decisions and overrides.

For the initial release, design telemetry for learning first. Treat academic integrity as a separate restricted workflow, not as a hidden behavioural ranking. A paste event, rapid completion, tab change, long idle period, large edit, multiple compile errors or AI use must never by itself be interpreted as proof of cheating.

**Important Vietnam legal gate:** Law 91/2025/QH15 on Personal Data Protection took effect on 1 January 2026, with Decree 356/2025/NĐ-CP also taking effect on 1 January 2026. Decree 356 Article 21 expressly lists several kinds of personal-data processing services, including educational applications/software with monitoring elements such as attendance tracking, video recording, behavioural scoring and emotion recognition, and automated personal-data processing services based on AI. Article 22 and following provisions set organizational/personnel/infrastructure and certificate requirements for organizations in the listed service categories. The precise applicability to this platform depends on the business model, role and feature set; counsel must classify it before implementing any surveillance or scoring feature.

**Singapore design gate:** PDPC’s ICT data-protection guide was revised on 20 July 2026 and explicitly covers AI-system risk assessment, prompt/input/output/tool-activity data, data minimisation, children’s data as a potentially more sensitive category, and oversight of outsourced data intermediaries.

## 2. Product data inventory

| Data category | Example | Purpose | Default posture |
|---|---|---|---|
| Identity and enrolment | Student ID, name, class, role, school email | Authentication, roster, gradebook | Collect minimum fields required by school |
| Learning content | Problem, concept tags, hints, course material | Teaching and practice | Prefer course-wide shared content without student identifiers |
| Student work | Source snapshot, submitted explanation, attachments | Grading, feedback, history | Store immutable versions with access boundaries |
| Execution records | Compiler diagnostics, tests, exit code, CPU/memory limits, timestamps | Correctness and troubleshooting | Bounded output; no arbitrary process output or secrets |
| Learning evidence | Problem attempts, concept evidence, delayed transfer, hint level | Mastery and learning analytics | Task-local, purpose-specific events |
| Operational telemetry | Request IDs, service errors, queue wait, app health | Reliability and security | Avoid including source code or student names in logs |
| Integrity evidence | Similarity report, source provenance, teacher notes, student response | Human review of a defined concern | Separate, restricted and short-lived |
| AI processing | Minimized code/context sent to model, output and rubric | Hint/review generation | Provider contract, purpose limitation, data minimisation |
| Consent/notice evidence | Student/guardian/institution notices and acknowledgments | Transparency and accountability | Versioned, retrievable proof; do not rely on default opt-in |

Student source code and activity logs can become personal data when associated with an identifiable learner. Removing a student name from a prompt does not necessarily anonymise it if the platform can link the submission back to the learner.

## 3. Recommended event model

Use an allowlisted task-local event taxonomy; do not stream every keystroke.

| Event | Store | Do not store |
|---|---|---|
| editor_session_started / ended | Session IDs and rounded timestamps | Key press timings or screen recording |
| source_snapshot_created | Snapshot ID, hash, size, file count, assignment/problem version | Full history of every character change |
| revision_checkpoint | Number of changed lines/blocks since prior checkpoint where useful | Raw key-by-key diff stream |
| paste_action (optional) | At most a coarse boolean/count when teacher has a justified disclosed use | Clipboard content, source app or clipboard history |
| compile_started / completed | Compiler profile/version, status, timing and bounded diagnostics | Unbounded compiler output or environment secrets |
| test_run_completed | Suite version, pass/fail by permitted test group, execution limits | Hidden test input/output in student-visible logs |
| hint_requested / exposed | Hint level, policy, problem version and outcome context | Unnecessary personal conversation transcript |
| submission_created | Immutable source hash, attempt ID, server timestamp | Silent overwriting of earlier submissions |
| feedback_viewed / challenged | Feedback ID, response type, review status | Device-wide browsing or attention tracking |
| mastery_evidence_added | Skill ID, evidence type, rubric/model versions | Opaque behavioural score |
| integrity_case_event | Case ID, evidence references, reviewer and decision | Unreviewable automated cheating label |

Use server-side source snapshots rather than browser-level raw keystroke monitoring. Prefer coarse checkpoints at run/submit events or explicit Save/Checkpoint actions. This captures enough source evolution to help the teacher understand revisions without recording every input event.

## 4. What not to collect

Prohibited by default in product design:
- raw per-key content or exact inter-key timing streams;
- clipboard contents or the origin application of a paste;
- browser history, unrelated tabs, other apps or device-wide process activity;
- webcam/microphone, face/voice/emotion or attention-recognition streams;
- continuous screenshots or screen recording;
- device location or personal-position data;
- private AI chats unrelated to the assignment;
- hidden student risk scores that cannot be inspected or challenged.

These items are not needed to provide a C compiler, reliable grader, progressive hints or mastery dashboard. They create substantial privacy, security, fairness and trust risks.

## 5. Learning telemetry versus integrity evidence

### Learning telemetry

Purpose: improve instruction, identify concepts that need reteaching and measure independent mastery.

Allowed examples:
- number of attempts and source checkpoints;
- compile/test categories and feedback loops;
- hint level exposed;
- success on a later hint-free transfer task;
- delayed retrieval evidence;
- time estimates with idle uncertainty, not exact attention tracking.

Derived measures should be explainable. A metric called “independent solve” should specify the hint policy, problem difficulty and number of later transfer observations.

### Integrity review

Purpose: help an instructor examine a specific, documented concern.

Potential evidence sources:
- similarity patterns across submissions, with legitimate shared starter code accounted for;
- source provenance and assignment snapshot history;
- unusual similarity to public/known solution material, where source rights and privacy permit;
- mismatch between submitted artifact and a later short oral/code walkthrough, where school policy authorizes this.

Do not treat these indicators as conclusive. There may be legitimate explanations such as pair programming, shared libraries, autocomplete, generated starter files, accessibility tools, AI assistance allowed by the teacher, or student collaboration.

Process requirements:
1. State the specific concern and relevant assignment policy.
2. Show the teacher the underlying evidence and known limitations.
3. Do not make an automated adverse decision.
4. Give the student notice and a meaningful opportunity to explain/respond.
5. Teacher decides and records rationale.
6. Provide correction/appeal and access to evidence where school policy/law permits.
7. Restrict access to the integrity case and record every access.

An integrity review should not feed back into mastery or motivation scores as a secret penalty.

## 6. Access control and data lifecycle

### Roles
- Student: own submissions, own learning profile, own hint history and own integrity-related evidence that can be disclosed under policy.
- Teacher: students and assignments within assigned classes; can review/override scores and manage course policy.
- TA: explicitly delegated subset of grading/student-data permissions; no default access to all school records.
- School administrator: roster and course administration as agreed with the institution.
- Platform operations: only production access needed for incident/support, time-limited and audited; no general access to student work by default.
- Data protection/security reviewer: audit evidence and incident scope under formal authorization.

### Controls
- Tenant/course/section isolation enforced server-side.
- Least privilege and separate content permissions from student-data permissions.
- Encryption in transit and at rest; separate secrets and signing keys.
- Immutable submission/source versions; append-only score and human-override events.
- Short-lived access grants for support, with break-glass logging.
- Log administrative and teacher access to integrity evidence.
- Export, correction, retention and deletion workflow with legal-hold exceptions.
- Backups follow documented lifecycle; deletion from active data and backup expiry are both defined.

### Retention

Do not invent one retention period for every event. Set separate periods by purpose and institution:
- student source/submission history: course/grade dispute retention set by institution;
- raw compiler/test output: shorter diagnostic window unless attached to an assessment record;
- detailed AI prompt/output: minimum required for reproducibility and appeal, with personal details redacted;
- aggregate/anonymised learning analytics: only after a documented re-identification-risk assessment;
- integrity case: defined policy period, restricted access and documented deletion;
- operational security logs: justified retention sufficient to investigate incidents.

Do not keep raw telemetry forever “for future AI analysis”.

## 7. AI provider and data-flow controls

Before any student source or personal data is sent to a model provider:
- identify controller, processor, subprocessor and recipient roles;
- map where data is stored and where inference/logging occurs;
- use a processor agreement/data processing addendum;
- confirm provider training use, retention, abuse monitoring, human access, subprocessors and deletion behavior;
- select region/endpoint and cross-border route intentionally;
- minimise prompt content and remove direct identifiers when possible;
- avoid sending hidden tests, student roster and grade records to a tutor;
- store model request IDs and rubric/prompt version rather than a full unnecessary conversation;
- provide an opt-out/fallback path that does not unfairly disadvantage a student;
- ensure provider failures do not silently change grades.

For C code review, the grader needs the source and rubric, not the student's name, email, full roster, unrelated history or identity number. Pseudonymisation lowers exposure but does not automatically remove legal obligations if re-linking is possible.

## 8. Jurisdiction-specific review flags

### 8.1 Vietnam — Law 91/2025/QH15 and Decree 356/2025/NĐ-CP

Verified status:
- Law 91/2025/QH15 was promulgated on 26 June 2025 and entered into force on 1 January 2026.
- Decree 356/2025/NĐ-CP was issued on 31 December 2025 and entered into force on 1 January 2026.
- The law applies to Vietnamese organizations/individuals, Vietnam-based foreign organizations/individuals, and foreign organizations/individuals directly involved in processing personal data of Vietnamese citizens and certain Vietnamese-origin persons residing in Vietnam.
- Article 24 addresses children and legal representatives. For a child, the legal representative generally exercises the data-subject rights on the child's behalf; disclosure of private-life/personal-secret information for a child aged seven or older requires consent of both child and legal representative.
- Article 21 of the Law provides for personal-data-processing impact assessment dossiers, and Article 20 addresses cross-border-transfer impact assessment. Decree 356 sets out required dossier contents and submission mechanics, including 60-day timing and updates.
- Decree 356 Article 21 includes educational software with monitoring elements such as attendance tracking, video recording, behavioural scoring and emotion recognition among personal-data-processing services. It also lists automated processing services based on AI.
- Decree 356 Articles 22–25 set conditions and certification processes for organizations providing personal-data-processing services. The service category and applicability to a particular SaaS platform require legal classification.
- The law's small-enterprise/start-up transition provision has exceptions; do not assume a small company can automatically avoid the impact-assessment or processing-service rules.

Product implications:
1. Avoid attendance surveillance, video recording, emotion recognition and hidden behavioural scoring in the product baseline.
2. Do not name a metric “cheating probability” or infer student character/attention from editing patterns.
3. Before offering SaaS to Vietnamese schools, counsel must assess whether the platform is a controller, processor, controller-and-processor, data-processing service provider or another defined role.
4. Counsel must determine whether AI features, telemetry and educational monitoring trigger Decree 356's certification/eligibility regime.
5. Map all transfers to overseas LLM, hosting, analytics, email, crash-reporting and support providers. Do not assume that pseudonymised code is automatically outside cross-border-transfer rules.
6. Prepare required processing and cross-border impact assessments and contracts before the relevant processing/transfer begins, subject to statutory exemptions and legal review.
7. Implement verifiable notices/consents, withdrawal, deletion/correction and rights-request workflows according to current rules.

### 8.2 Singapore — PDPA / PDPC guidance

The Singapore PDPC's Guide to Data Protection Practices for ICT Systems was revised on 20 July 2026. It:
- identifies children's personal data as data that may be more sensitive and calls for data minimisation;
- asks organisations to inventory data, map data flows and set retention/deletion processes;
- recommends a risk assessment when adopting AI systems;
- calls for documented safeguards covering AI end-user prompts, inputs, generated outputs and agent/tool activity data;
- says organisations remain accountable for personal data processed on their behalf by data intermediaries and should conduct due diligence.

The PDPC's advisory guidance on minors says the capacity of a minor to consent depends on applicable law and circumstances; a 13-year-old general guide appears in earlier PDPC advisory material, but this is not a substitute for legal advice about the actual student's capacity and context.

Product implications:
- use a school/vendor data-processing agreement and clearly assign controller/data intermediary responsibilities;
- do not rely on an obscure blanket checkbox;
- use age-appropriate privacy notice and institutional/guardian workflows where required;
- conduct a DPIA before introducing AI, behavioral analytics or integrity telemetry;
- document AI data flows and provider/subprocessor due diligence;
- keep retention/deletion controls and incident response procedures.

### 8.3 Other jurisdictions

The target market is not decided. Before launch, screen for:
- US FERPA requirements when the platform handles education records for covered educational institutions;
- COPPA if services are directed to children under 13 or have relevant actual knowledge of such users;
- GDPR and national child-consent rules if processing falls within EU/EEA scope;
- local education-sector procurement, safeguarding, student-record and data-residency rules.

This is a jurisdiction triage list, not a conclusion that any named law applies.

## 9. Minimum privacy impact assessment

Before pilot, document:
1. data controller, processor and subprocessor map;
2. student age range, school and operating jurisdictions;
3. exact purpose and legal basis for every data category;
4. field-level data inventory and data-flow diagram;
5. student, parent/guardian, teacher and school notices;
6. telemetry necessity and less-intrusive alternatives;
7. AI provider inputs/outputs, region, retention and model-training terms;
8. cross-border transfer analysis;
9. security controls and threat model;
10. retention, deletion, correction, export and appeal process;
11. risk to minors, accessibility users and students with different prior experience;
12. residual risk decision and accountable approver.

## 10. Product decisions and blockers

### Adopt now as design constraints
- no raw keylogging or clipboard collection;
- no webcam, microphone, emotion or attention tracking;
- use snapshots/checkpoints and outcome events rather than per-keystroke streams;
- no automatic cheating classification or punitive hidden behaviour score;
- keep learning analytics and integrity cases separate;
- make collected data, purpose and retention visible to students and the school;
- give students access to relevant evidence and a review/appeal path;
- use minimum data in AI prompts and verify provider data terms;
- audit all access to student source and integrity records.

### Blocked pending institutional/legal review
- exact telemetry used for student grading or integrity signals;
- any attendance/video/behaviour/emotion monitoring;
- any automated behavioural or misconduct scoring;
- AI provider and cross-border transfer selection;
- retention period and access model for minors' work;
- Vietnam certificate/processing-service applicability;
- final controller/processor roles and school agreement.

## 11. Sources reviewed

### Vietnam — primary / official
- [Law 91/2025/QH15 — Government legal portal](https://vanban.chinhphu.vn/?docid=214590&pageid=27160&typegroupid=3) — promulgated 26 June 2025; effective 1 January 2026.
- [Law 91/2025/QH15 — Official Gazette](https://congbao.chinhphu.vn/van-ban/luat-so-91-2025-qh15-45578.htm) — official publication record.
- [Ministry of Public Security — child personal data under Law 91/2025](https://bocongan.gov.vn/chinh-sach-phap-luat/bai-viet/bao-ve-du-lieu-ca-nhan-trong-mot-so-hoat-dong-1754989261) — Article 24 summary.
- [Decree 356/2025/NĐ-CP — English text](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html) — Article 19 impact assessment, Article 20 updates, Articles 21–25 personal-data-processing services and certification.
- [Law 91/2025/QH15 — English text](https://english.luatvietnam.vn/dan-su/law-on-personal-data-protection-law-no-91-2025-qh15-405135-d1.html) — scope, children, processing impact and cross-border-transfer provisions.

### Singapore — PDPC
- [Guide to Data Protection Practices for ICT Systems, revised 20 July 2026](https://www.pdpc.gov.sg/-/media/Files/PDPC/PDF-Files/Other-Guides/Tech-Omnibus/Guide-to-Data-Protection-Practices-for-ICT-Systems.pdf?la=en) — data minimisation, children’s data, AI input/output controls, data intermediary accountability and lifecycle.
- [Advisory Guidelines on the PDPA for Selected Topics, revised 4 October 2021](https://www.pdpc.gov.sg/-/media/Files/PDPC/PDF-Files/Advisory-Guidelines/AG-on-Selected-Topics/Advisory-Guidelines-on-the-PDPA-for-Selected-Topics-4-Oct-2021.pdf?la=en) — older guidance on minors and consent; verify current rules before relying on it.

---
This is a preliminary product/legal risk register, not legal advice. It does not authorize collecting student telemetry or launching AI processing. No student data or source code was accessed or processed for this report.

---

## Scope note — 2026-12-04

Current product scope is a public self-learning platform with one administrator and individual users, not a school/classroom deployment. Target age is now explicitly 12–20; child/minor safeguards are release gates, not optional later enhancements. Competitive ranking remains but must be pseudonymous/opt-out and must not reveal exact age, school, contact details or private learning records. The sole admin may inspect and manage all learners through private, MFA-protected, audited controls. Reassess privacy, age, controller/processor, notice/consent, retention and hosting obligations for a public service and possible minors. Remove classroom gradebook, roster and teacher-review workflows from the initial product. Keep data minimisation, no raw keylogging/device surveillance, transparent learning telemetry, and no automated misconduct verdict. Defer integrity review unless a real public-platform abuse/use case justifies it.
