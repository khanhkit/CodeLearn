# Báo cáo Autopilot v3: đủ 1000 bản ghi, chưa green toàn bộ

## Kết quả chính

Đã bổ sung **71 bài tự soạn, số 930-1000**, tách nguồn gốc khỏi 929 bài PDF. Catalog có đủ **1000 ID thật**, không dùng placeholder. Đồng thời đã chuẩn hóa hợp đồng chấm và chạy reference C cho **101 bài: 1-30 và 930-1000**. **899 bài nguồn từ 31-929 chưa hoàn tất chuẩn hóa ngữ nghĩa.** Không đánh đồng đủ số bản ghi với đủ bài chấm tự động.

Đây là công việc thực hiện đồng bộ trong cuộc hội thoại, không phải tiến trình nền 120 phút. Không có worker nền tiếp tục chạy sau khi trả lời. Checkpoint được ghi thành file để có thể tiếp tục đúng phiên bản, nhưng không tự tạo lịch chạy hoặc phiên thực thi mới.

## 1. Bộ bài tốt nghiệp được thêm

| Dải | Nội dung |
|---|---|
| 930-939 | Sổ quỹ: số dư, vốn tối thiểu, chuỗi thu, đoạn lợi nhất, đoạn cân bằng |
| 940-949 | Cảm biến: ngưỡng, biến thiên, đỉnh, nén nhóm, trung vị, đoạn tăng |
| 950-959 | Văn bản ASCII: từ, chữ số, ngoặc, đối xứng, tần suất, đoạn không lặp |
| 960-969 | Bản đồ: biên, chu vi, hàng/cột, vùng liên thông, BFS đường đi |
| 970-979 | Giải đấu: bản ghi, xếp hạng, tie-break, thống kê, quan hệ trội |
| 980-989 | Robot: tọa độ, hướng, khung bao, vị trí đã ghé, trở lại gốc |
| 990-999 | Thuật toán: nghịch thế, LIS, DP không chọn kề, đa số, đoạn tối ưu |
| 1000 | Kho hàng có giao dịch: nhập/xuất/truy vấn, không trừ kho khi xuất thất bại |

Đây là các nhiệm vụ nhỏ có tiến trình trong bảy cụm và một đồ án tổng hợp, không phải 71 đồ án lớn. Một số kỹ thuật cố ý lặp lại để tích hợp kỹ năng trong bối cảnh mới. Không tuyên bố 71 thuật toán hoàn toàn mới hoặc độc quyền.

Mỗi bài mới có đề tiếng Việt, IO, giới hạn, quy tắc hòa/biên, ví dụ công khai, C reference, Python oracle, test có seed tái lập, gợi ý và source Mermaid control-flow. Các test là dữ liệu luyện tập được tạo có chủ đích, không phải dữ liệu thực tế.

## 2. Chuẩn hóa bài nguồn 1-30

Đã giữ raw text và provenance cũ, bổ sung công thức tuyến tính rõ ràng, IO, miền dữ liệu và kiểu checker. IO/giới hạn là quyết định biên tập để chấm tự động, không gán thành nguyên văn của sách. Các tổng số thực có tolerance tuyệt đối/tương đối 1e-8; giai thừa/tích được giới hạn để vừa số nguyên 64-bit. Có xử lý riêng n=1, x=0, x âm và quy ước x^0.

Các công thức thuộc hai trang nguồn đã được xem trực quan trong phiên này. Điều đó không có nghĩa toàn bộ công thức của 929 bài đã được duyệt.

## 3. Kiểm chứng đã thực sự chạy

| Hạng mục | Kết quả | Phạm vi bằng chứng |
|---|---|---|
| Inventory/schema | Passed | 1000 bản ghi; 929 source + 71 original; 14 kiểm tra catalog |
| Build reference C11 | Passed | 101 reference với GCC 13.2.0, Wall/Wextra/Werror/pedantic |
| Normal execution | Passed | 3244/3244 fixture trên 101 bài |
| UBSan | Passed | 3244/3244 fixture trên 101 bài |
| AddressSanitizer + UBSan | Passed trong phạm vi ghi rõ | 3244/3244 fixture, ASAN_OPTIONS=detect_leaks=0 |
| LeakSanitizer | Not run thành công | Lần thử ban đầu lỗi do ptrace; giữ log thất bại, không đổi thành pass |
| Miền nhỏ vét cạn | Passed | 10506 lần so sánh C/Python trên 71 bài mới, chỉ vét cạn miền nhỏ đã định nghĩa |
| Checker unit tests | Passed | 23/23, gồm NaN/Infinity, exponent quá lớn, token thừa, Unicode whitespace |
| Semantic mutants | Passed | 17/17 lỗi cố ý được test phát hiện; không phải mutation coverage toàn diện |
| Input contract | Passed | Toàn bộ 3244 fixture nằm trong miền đề |
| Flowchart AST/graph | Passed | 101 source Mermaid, liên kết node và reachability được kiểm tra |
| Render Mermaid | Not run | Không có renderer trong môi trường; không tuyên bố SVG đã render |
| Sandbox/web/browser | Not run | Chưa triển khai engine, API hoặc giao diện học |
| Toàn bộ 1000 bài judge-ready | Chưa đạt | 899 bài nguồn còn là draft ngữ nghĩa |

Cờ Werror chỉ áp cho reference do assistant soạn, không phải quyết định biến mọi warning của bé thành lỗi chấm. Các giới hạn CPU/memory trong catalog là profile đề xuất; local harness không chứng minh đã cưỡng chế đầy đủ các giới hạn đó.

Tài liệu GCC chính thức đã được tra cứu cho warning và sanitizer. Phiên bản tài liệu web không được dùng để giả định phiên bản compiler: compiler thực tế được ghi riêng trong evidence/environment.json và từng báo cáo chạy.

## 4. Loop review + critic có thay đổi thực tế

1. Soạn 71 bài và chạy reference/oracle.
2. Bổ sung 30 bài nguồn được chuẩn hóa rõ IO/công thức, chạy lại tập mở rộng.
3. Critic yêu cầu thêm biên/tie-break, làm rõ token whitespace, giới hạn numeric parser và tách local test khỏi sandbox.
4. Test checker thực sự đỏ ở Unicode whitespace của số thực. Sửa parser, chạy lại đạt 23/23. Có log đỏ và log xanh riêng.
5. Lần chạy ASan mặc định thất bại ở LeakSanitizer do môi trường ptrace. Giữ nguyên log; chạy Address+UB với leak checking loại trừ rõ ràng. Không hạ tiêu chí leak thành pass.
6. Schema migration thực sự đỏ vì nhánh provenance bị áp sai. Sửa điều kiện source/authored, chạy lại 14 kiểm tra catalog.
7. Bổ sung ràng buộc hash giữa bằng chứng và verifier/spec/C/test; chạy lại reference trên phiên bản hiện tại. Mutant và miền nhỏ đều có bằng chứng thực thi.

Đây là review và critic của cùng một assistant, không phải independent review. Nhật ký nằm trong evidence/review-history-v3.json. Không lặp lại kiểm tra không đổi chỉ để tăng số vòng hoặc đổi màu.

## 5. Định nghĩa green được giữ nguyên

- **Green inventory:** đủ 1000 ID, nguồn gốc rõ ràng, schema và integrity đạt.
- **Green local subset:** 101 bài đạt các test thực thi đã liệt kê. Không phải chứng minh đúng trên mọi input có thể có.
- **Green toàn bộ nội dung:** chưa đạt vì 899 bài chưa có hợp đồng chấm/reference/test phù hợp từng loại.
- **Green guided mode:** chưa đạt vì Mermaid chưa render và chưa duyệt chất lượng sơ đồ dạy học.
- **Green triển khai:** chưa đạt vì chưa có engine/sandbox/browser/restore evidence.

Không đổi status của 1000 bài thành published. Schema từ chối nếu chỉ sửa status mà thiếu các điều kiện xuất bản. Các bản ghi mới và đã chuẩn hóa ở trạng thái in_review; 899 bản ghi còn lại là draft.

## 6. Phạm vi an toàn của local harness

verify_references.py chỉ dùng để chạy **reference tin cậy do gói này cung cấp**, không dùng để chạy code bé gửi hoặc code tải từ repo không tin cậy. Timeout subprocess không phải sandbox. Sanitizer không thay thế cách ly VM, network, filesystem hoặc quyền hệ điều hành.

Gói có test ẩn và lời giải; chỉ dành cho bố/developer. Không đưa research_info.json, thư mục private hoặc ZIP này vào public static directory. public_preview.json chỉ là projection xem trước có allowlist, không phải endpoint đã triển khai hoặc nội dung đã được phép xuất bản.

## 7. Công việc còn lại, không đẩy thành câu hỏi cho người dùng

71 bài bổ sung đã được người dùng cho phép tự soạn và đã hoàn thành phần local verification. Phần còn lại là công việc thực thi chưa làm xong, không phải thiếu phê duyệt để bắt đầu:

- 31-76: số học, chữ số, căn lồng, phương trình; cần diễn giải công thức và quy ước biên.
- 77-121: chương trình/hàm, ngày tháng, hình in; xử lý các meta-task yêu cầu viết lại cả chương.
- 122-310: mảng và hợp đồng hàm; định nghĩa index/sentinel/serialization.
- 311-474: ma trận, ma trận vuông và biến đổi.
- 475-701: cấu trúc dữ liệu, chuyển operator C++ thành hàm C với adaptation log.
- 702-768: đệ quy; tách đúng kết quả khỏi yêu cầu kỹ thuật.
- 769-777: con trỏ/đọc hiểu; không so địa chỉ bộ nhớ bằng exact output.
- 778-860: danh sách liên kết và cấu trúc bản ghi.
- 861-929: cây, serialization, tính chất cấu trúc và mâu thuẫn nguồn.

Với từng lô: chuẩn hóa theo loại bài -> oracle/reference -> test biên/đối chiếu -> checker -> sơ đồ -> review/critic -> sửa -> chạy lại đúng phần bị ảnh hưởng. Không coi mọi bài là program_io hoặc tự điền cùng một hợp đồng cho toàn bộ ngân hàng.

## 8. Tái lập và checkpoint

Trong ZIP có scripts, baseline, evidence và checkpoint.json. README nêu thứ tự chạy và trust boundary. Không có script chạy nền 120 phút hoặc tự triển khai hạ tầng. Những lệnh tái lập chỉ chạy khi người dùng/developer chủ động thực thi trong môi trường phù hợp.

Checkpoint giữ mục tiêu **toàn bộ 1000 bài**, danh sách đã kiểm chứng, phần còn lại và hash artifact. Không reset hoặc hạ tiêu chí green.

**Kết luận cuối:** đủ 1000 bản ghi; 101 bài có kiểm chứng local; 899 bài còn phải chuẩn hóa. Phiên này chưa hoàn thành yêu cầu “hoàn toàn green”.
