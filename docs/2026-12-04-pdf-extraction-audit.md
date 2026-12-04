# PDF Extraction Audit — User-Provided 1,000-Exercise File

- Date: 2026-12-04 ICT
- State: `EXTRACTED_RAW / NUMBERED_INDEXED / NOT_READY_FOR_PUBLICATION`
- Source path (input): `/home/coder/MCP/KitControl/.tmp/1000 bài tập lập trình.pdf`
- Preserved project copy: `source/1000-bai-tap-lap-trinh-user-provided.pdf`
- SHA-256: `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`
- Size: 627,087 bytes; PDF 1.5; 70 pages; no `/Encrypt` entry.
- Extractor: standard-library-only Python reader for this PDF's xref stream, Flate streams, ToUnicode CMaps and embedded TrueType cmap fallback. No package was installed.

## 1. Extraction results

- 70 pages in the page tree. Page 1 is image-only; pages 2–70 have extractable text/vector content.
- 23,480 text blocks and 87,440 Unicode characters extracted.
- No replacement characters (`U+FFFD`), NULs or unexpected control characters in the extracted text. This is a structural sanity check, not proof of transcription accuracy.
- Raw text blocks retain page number, PDF object, font, x/y placement and source order in `source/extraction/text-blocks.jsonl`. `pages.txt` is a convenience reading view, not a canonical reconstruction.
- The extracted block arrangement separates many Vietnamese accents, equation glyphs and superscripts into positioned objects. Reading order and mathematical expressions require visual verification before normalization.
- No OCR or visual render inspection was possible in this KitMCP workspace: no PDF renderer/OCR executable or compatible Python package is installed. Page 1, diagrams and formula layout therefore remain unreviewed.

## 2. Numbered item inventory

The left-margin numbered markers contain exactly **929 distinct IDs, 1–929**, each appearing once, with no missing ID in that range. This does **not** prove that the document contains the 1,000 exercises claimed by its filename. The current file provides evidence for 929 numbered items; the remaining 71 are absent from the detected numbered sequence and must be reconciled against the teacher's canonical copy or source index. Additionally, 12 items explicitly require C++ operator overloading; the other 917 remain language-unclassified.

| Chapter label detected | Observed topic heading | Item range | Count | PDF pages |
|---:|---|---:|---:|---:|
| 1 | LƯU ĐỒ THUẬT TOÁN | 1–76 | 76 | 2-5 |
| 2 | LẬP TRÌNH VỚI NGÔN NGỮ C | 77–81 | 5 | 6-6 |
| 3 | CÁC CẤU TRÚC ĐIỀU KHIỂN | 82–114 | 33 | 7-10 |
| 4 | HÀM | 115–121 | 7 | 11-11 |
| 5 | MẢNG MỘT CHIỀU | 122–310 | 189 | 12-24 |
| 6 | MA TRẬN | 311–428 | 118 | 25-31 |
| 7 | MA TRẬN VUÔNG | 429–474 | 46 | 32-34 |
| 8 | TRỪU TƯỢNG HÓA DỮ LIỆU | 475–701 | 227 | 35-50 |
| 10 | ĐỆ QUY | 702–768 | 67 | 51-55 |
| 11 | KỸ THUẬT LẬP TRÌNH CON TRỎ | 769–777 | 9 | 56-57 |
| 12 | DANH SÁCH LIÊN KẾT | 778–860 | 83 | 58-66 |
| 13 | CÂY NHỊ PHÂN | 861–929 | 69 | 67-70 |

Chapter 9 was not detected in the page text. The observed sequence jumps from Chapter 8 (items 475–701) to Chapter 10 (items 702–768). Do not manufacture a Chapter 9 label or reassign items until the original table of contents/cover and source version are visually reviewed.

The per-item number/page index is `source/extraction/exercise-number-index.csv`. Each row is only `NUMBERED_ITEM_LOCATED`: it does not yet contain a validated title, full statement, I/O contract, constraints, example, language standard, reference solution or tests. Chapter assignment is inferred from the chapter heading and range/page boundary and must be confirmed.

## 3. Language classification

Twelve items (491–492, 501–504, 516–521; PDF pages 36–37) explicitly request overloaded operators (`operator +`, `-`, `*`, `/`, `++`, `--`) and therefore require C++ if preserved as written. These must not be sent to the C toolchain. The other 917 items are not yet proven C-only; see [`Corpus Language Audit`](./2026-12-04-corpus-language-audit.md).

## 4. Provenance and attribution discrepancy

The user states that the teacher shared this collection publicly without copyright restrictions and previously identified Nguyễn Tấn Trần Minh Khang as the teacher attribution to preserve. The PDF's embedded `/Author` metadata decodes to **“Gia Lộc Tấn”**. That metadata may reflect a compiler/editor or another contributor; it does not by itself prove authorship or ownership. The raster-only first page and any rights/acknowledgement page have not been inspected. Preserve the user's provenance statement as user-provided evidence, but mark attribution and rights-page verification as pending. Do not label the file CC BY, CC0 or public domain without an explicit source statement.

The earlier encrypted mirror remains a separate version and must not be conflated with this user-provided copy.

## 5. Quality and publication gates

1. Visually inspect the cover, contents, first/last pages, chapter transitions, sample formulas, code, tables and diagrams.
2. Compare the extracted text against the page image, especially Vietnamese diacritics, equations, bounds, array indices and code.
3. Segment the 929 numbered items into immutable source records; preserve page spans and original wording.
4. Classify C vs C++ vs language-unspecified; do not silently translate C++ constructs into C.
5. Have a subject-matter reviewer resolve missing input/output contracts and ambiguous statements.
6. Author independent reference solutions and public/hidden tests; validate deterministic grading and sandbox limits.
7. Publish only after content, rights, safety and test gates pass.

## 6. Reproduction

From the KitControl root:

```bash
python3 projects/KitControl/research/CodePracticePlatform/source/tools/pdf_text_extract.py \
  '.tmp/1000 bài tập lập trình.pdf' \
  --out-dir projects/KitControl/research/CodePracticePlatform/source/extraction
```

The source PDF is preserved unchanged. Re-run the checksum after any transfer. The parser intentionally refuses encrypted PDFs and does not perform OCR or bypass access controls.
