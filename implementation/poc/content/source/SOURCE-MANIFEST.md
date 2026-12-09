# Source Manifest — C Programming Exercise Collection

This manifest distinguishes the user-provided PDF from the earlier public mirror. They are separate source versions and must not be silently merged.

## Version B — user-provided PDF (current working source)

- File: `1000-bai-tap-lap-trinh-user-provided.pdf`
- Supplied path: `/home/coder/MCP/KitControl/.tmp/1000 bài tập lập trình.pdf`
- Preserved path: `source/1000-bai-tap-lap-trinh-user-provided.pdf`
- Received: 2026-12-04 ICT
- Byte size: 627,087
- SHA-256: `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`
- PDF version: 1.5
- Encryption: none detected (`/Encrypt` absent)
- Page count: 70
- Embedded text: pages 2–70; page 1 is image-only
- Metadata: Author field decodes to `Gia Lộc Tấn`; CreationDate `2017-04-02 22:55:31 +07:00`; ModDate `2021-03-22 01:54:56 UTC`; Creator `Microsoft Word 2016`; Producer `iLovePDF`.
- Extraction: standard-library-only Python parser stored at `tools/pdf_text_extract.py`; extraction records stored under `extraction/`.
- Extracted: 23,480 positioned text blocks; 87,440 Unicode characters; 929 unique numbered markers (1–929), each occurring once.
- Language evidence: 12 explicit C++ operator-overload items (491–492, 501–504, 516–521); remaining 917 are unclassified. The source should be treated as mixed/unknown until item-level review.
- Not yet verified: 1,000-item completeness; cover/author/rights page; the 71-item difference; missing Chapter 9 heading; Vietnamese glyph/diacritic composition; equations, diagrams, reading order and all exercise statements.
- Current status: `EXTRACTED_RAW / NUMBERED_INDEXED / NOT_READY_FOR_PUBLICATION`.

### User-provided provenance statement

The user states that the teacher shared the collection publicly without copyright restrictions and previously identified Nguyễn Tấn Trần Minh Khang as the teacher attribution to preserve. This is recorded as user-provided provenance (`USER_CONFIRMED_PUBLIC_NO_COPYRIGHT`), not independently verified legal advice or a Creative Commons/public-domain license grant. The PDF's embedded Author metadata says `Gia Lộc Tấn`; that field may describe a compiler/editor/contributor and does not alone establish authorship or ownership. The first page is image-only and has not been visually reviewed. Verify the canonical cover, acknowledgements and rights page before public/commercial publication, and preserve attribution as required by the source/teacher.

## Version A — earlier public Drive mirror (historical, restricted)

- File: `1000-bai-tap-thay-nguyen-tan-tran-minh-khang.pdf`
- Candidate Drive URL: https://drive.google.com/file/d/1Bk3L1PaAK44nSs5EzjOREkmhQedP8ghV/view
- Downloaded: 2026-12-04 ICT
- Byte size: 1,009,451
- SHA-256: `9f9a35763d2e1580782ee73df3b85a2550913014adeabe9708cae5672fb4a2e7`
- PDF header: PDF 1.5
- Encryption: Standard Security Handler, revision 4, AESV2 (AES-128)
- Permission integer P: -1340 (unsigned 0xFFFFFAC4)
- Permission flags decoded: printing allowed; modify contents/copy-extract/annotations/forms/assemble prohibited; accessibility extraction and high-resolution printing allowed.
- Extraction: not performed; no password bypass, permission override or decryption attempted.
- Status: `SOURCE_RETRIEVED / EXTRACTION_NOT_PERFORMED`.

## Source handling rules

- Never treat Version A and Version B as identical because filenames or titles are similar. Compare SHA-256, page count, title/edition and contents first.
- Preserve both original files unchanged; new corrections belong in normalized records with explicit provenance.
- Do not silently label the collection CC BY, CC0 or public domain unless the canonical source says so.
- Do not treat PDF metadata as a definitive ownership record.
- Do not release a task until its source page, original statement, rights/provenance, language, specification, reference solution and tests have passed review.
