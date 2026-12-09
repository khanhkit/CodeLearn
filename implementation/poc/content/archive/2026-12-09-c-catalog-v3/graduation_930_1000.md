# Bộ bài tốt nghiệp 930-1000

**Phiên bản:** 3.0.0. Đây là 71 bài tự soạn theo yêu cầu, không phải nội dung trích từ PDF. Các bài được tổ chức thành nhiệm vụ nhỏ trong bảy cụm, kết thúc bằng một đồ án tổng hợp; không phải 71 đồ án lớn hoặc 71 thuật toán hoàn toàn mới.

**Trạng thái:** có hợp đồng chấm và reference C đã chạy local; chưa xuất bản lên web. Input/test được tạo cho bài học và có seed tái lập, không phải dữ liệu thực tế. Gợi ý và lời giải mẫu nằm trong gói dành cho bố/developer; không đưa toàn bộ thư mục private xuống browser.

| Dải bài | Cụm |
|---|---|
| 930-939 | Sổ quỹ và giao dịch |
| 940-949 | Cảm biến và chuỗi thời gian |
| 950-959 | Văn bản ASCII |
| 960-969 | Bản đồ nhị phân và BFS |
| 970-979 | Bản ghi và xếp hạng giải đấu |
| 980-989 | Robot và mô phỏng tọa độ |
| 990-999 | Thử thách thuật toán |
| 1000-1000 | Đồ án tổng hợp kho hàng |

## Bài 930: Sổ quỹ: số dư cuối

Số dư ban đầu bằng 0. Giao dịch dương là thu, âm là chi. Tính số dư sau tất cả giao dịch.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên là số dư cuối. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
7
```

**Gợi ý thiết kế:**
1. Khởi tạo số dư bằng 0
2. Duyệt giao dịch và cộng vào số dư
3. In số dư cuối

**Tài sản trong gói:** `private/bt-0930/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 931: Sổ quỹ: tổng khoản thu

Chỉ cộng các giao dịch dương; giao dịch 0 không phải khoản thu.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
7
```

**Gợi ý thiết kế:**
1. Khởi tạo tổng thu
2. Cộng từng giá trị dương
3. In tổng thu

**Tài sản trong gói:** `private/bt-0931/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 932: Sổ quỹ: tổng khoản chi

Tính tổng trị tuyệt đối của các giao dịch âm.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Khởi tạo tổng chi
2. Trừ từng giao dịch âm khỏi tổng
3. In tổng chi

**Tài sản trong gói:** `private/bt-0932/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 933: Sổ quỹ: lần đầu âm quỹ

Tìm chỉ số giao dịch đầu tiên làm số dư cộng dồn nhỏ hơn 0. Chỉ số bắt đầu từ 1.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** In chỉ số đầu tiên; in 0 nếu không âm quỹ. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Cộng dồn từ đầu
2. Ghi chỉ số đầu tiên có số dư âm
3. In chỉ số hoặc 0

**Tài sản trong gói:** `private/bt-0933/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 934: Sổ quỹ: số vốn tối thiểu

Tìm số dư ban đầu nhỏ nhất không âm để số dư sau mọi giao dịch đều không âm.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên là vốn tối thiểu. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Theo dõi tổng tiền tố nhỏ nhất kể cả 0
2. Lấy đối của mức thấp nhất nếu âm
3. In vốn cần có

**Tài sản trong gói:** `private/bt-0934/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 935: Sổ quỹ: đỉnh số dư

Tính số dư lớn nhất từng đạt được, kể cả số dư 0 trước giao dịch đầu.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
7
```

**Gợi ý thiết kế:**
1. Khởi tạo đỉnh bằng 0
2. Cập nhật số dư và đỉnh
3. In đỉnh

**Tài sản trong gói:** `private/bt-0935/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 936: Sổ quỹ: chuỗi ngày thu liên tục

Tìm số giao dịch dương liên tiếp dài nhất. Giá trị 0 hoặc âm ngắt chuỗi.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên là độ dài lớn nhất. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Duyệt từng giao dịch
2. Tăng độ dài nếu dương, ngược lại về 0
3. Giữ độ dài lớn nhất

**Tài sản trong gói:** `private/bt-0936/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 937: Sổ quỹ: đoạn giao dịch lợi nhất

Tìm tổng lớn nhất của một đoạn liên tiếp không rỗng. Nếu mọi giao dịch âm, vẫn phải chọn ít nhất một.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên có thể âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
7
```

**Gợi ý thiết kế:**
1. Khởi tạo bằng giao dịch đầu
2. Chọn nối đoạn cũ hoặc bắt đầu đoạn mới
3. Cập nhật tổng tốt nhất

**Tài sản trong gói:** `private/bt-0937/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 938: Sổ quỹ: số đoạn cân bằng

Đếm các đoạn liên tiếp không rỗng có tổng bằng 0. Hai đoạn khác vị trí được tính riêng.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Chọn đầu đoạn
2. Mở rộng cuối đoạn và cộng dồn
3. Đếm khi tổng bằng 0

**Tài sản trong gói:** `private/bt-0938/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 939: Sổ quỹ: ngày cân bằng hai phía

Tìm chỉ số nhỏ nhất sao cho tổng các giao dịch trước nó bằng tổng các giao dịch sau nó; không tính giao dịch tại vị trí đó.

**Input:** Dòng đầu n; dòng tiếp theo n số nguyên a[i] theo thứ tự thời gian.

**Output:** Chỉ số 1-based; 0 nếu không có. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Tiền tính bằng đơn vị nguyên, không làm tròn.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1
7
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Tính tổng toàn bộ
2. So sánh tổng trái và tổng phải từng vị trí
3. In vị trí đầu hoặc 0

**Tài sản trong gói:** `private/bt-0939/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 940: Cảm biến: đếm vượt ngưỡng

Đếm mẫu có giá trị lớn hơn k, không tính bằng k.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt mẫu
2. Đếm khi giá trị lớn hơn ngưỡng
3. In số lượng

**Tài sản trong gói:** `private/bt-0940/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 941: Cảm biến: cảnh báo liên tục

Tìm độ dài đoạn liên tiếp dài nhất mà mọi mẫu đều lớn hơn k.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Theo dõi chuỗi vượt ngưỡng
2. Reset khi không vượt
3. In chuỗi dài nhất

**Tài sản trong gói:** `private/bt-0941/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 942: Cảm biến: biến thiên mạnh nhất

Tính max |a[i]-a[i-1]|. Với một mẫu, kết quả là 0. Ngưỡng k được đọc nhưng không dùng.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt các cặp kề nhau
2. Lấy độ chênh tuyệt đối
3. Giữ lớn nhất

**Tài sản trong gói:** `private/bt-0942/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 943: Cảm biến: số lần đổi dấu

Đếm cặp mẫu kề nhau có tích âm. Giá trị 0 không tạo đổi dấu. k không dùng.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt cặp kề
2. Kiểm tra hai dấu trái nhau và khác 0
3. Đếm

**Tài sản trong gói:** `private/bt-0943/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 944: Cảm biến: đỉnh cục bộ

Đếm vị trí bên trong dãy có giá trị lớn hơn nghiêm ngặt cả hai hàng xóm. Hai đầu không được tính. k không dùng.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Bỏ hai đầu
2. So sánh với hai hàng xóm
3. Đếm đỉnh nghiêm ngặt

**Tài sản trong gói:** `private/bt-0944/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 945: Cảm biến: nén mẫu lặp liên tiếp

Giữ một giá trị đại diện cho mỗi nhóm mẫu bằng nhau liên tiếp. k không dùng.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** In số nhóm, sau đó các giá trị đại diện theo thứ tự; phân cách bằng khoảng trắng. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
1
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
1
5
```

**Gợi ý thiết kế:**
1. Khởi tạo danh sách rỗng
2. Thêm khi khác mẫu trước
3. In số nhóm và đại diện

**Tài sản trong gói:** `private/bt-0945/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 946: Cảm biến: trung vị thấp

Sắp xếp bản sao dãy tăng dần và lấy phần tử ở vị trí floor((n-1)/2) theo chỉ số 0-based. k không dùng.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên là trung vị thấp. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
5
```

**Gợi ý thiết kế:**
1. Sắp xếp bản sao
2. Chọn vị trí giữa thấp
3. In giá trị

**Tài sản trong gói:** `private/bt-0946/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 947: Cảm biến: sai lệch tuyệt đối

Tính tổng |a[i]-k|.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Khởi tạo tổng
2. Cộng độ lệch tuyệt đối từng mẫu
3. In tổng

**Tài sản trong gói:** `private/bt-0947/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 948: Cảm biến: số lần cắt ngưỡng

Đếm cặp kề nằm ở hai phía của phân hoạch a<=k và a>k. Bằng k thuộc phía thấp.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Gán mỗi mẫu vào phía thấp/cao
2. So sánh phía của cặp kề
3. Đếm khi khác phía

**Tài sản trong gói:** `private/bt-0948/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 949: Cảm biến: đoạn tăng nghiêm ngặt

Tìm độ dài đoạn liên tiếp tăng nghiêm ngặt dài nhất. Một mẫu có độ dài 1. k không dùng.

**Input:** Dòng đầu n và ngưỡng k; dòng sau n số nguyên a[i].

**Output:** Một số nguyên dương. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i], k <= 1000000. Thứ tự mẫu giữ nguyên; chỉ số 1-based.

### Ví dụ 1

Input:
```text
1 0
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1 5
5
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Khởi tạo độ dài bằng 1
2. Nối nếu mẫu sau lớn hơn
3. Giữ độ dài tốt nhất

**Tài sản trong gói:** `private/bt-0949/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 950: Văn bản: đếm từ

Một từ là đoạn tối đa các byte khác dấu cách ASCII 32. Đếm số từ.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Duyệt từng byte
2. Đếm đầu từ khi trước đó là cách hoặc đầu chuỗi
3. In số từ

**Tài sản trong gói:** `private/bt-0950/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 951: Văn bản: từ dài nhất

Tìm độ dài từ dài nhất theo định nghĩa từ là đoạn không chứa dấu cách ASCII. Chuỗi không có từ cho kết quả 0.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Theo dõi độ dài từ hiện tại
2. Reset khi gặp cách
3. Giữ lớn nhất

**Tài sản trong gói:** `private/bt-0951/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 952: Văn bản: đếm chữ số

Đếm các byte từ 0 đến 9; không diễn giải số nhiều chữ số.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt byte
2. Kiểm tra trong khoảng chữ số
3. Đếm

**Tài sản trong gói:** `private/bt-0952/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 953: Văn bản: tổng chữ số

Cộng giá trị từng chữ số xuất hiện trong dòng; bỏ qua byte khác.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt byte
2. Đổi chữ số thành giá trị
3. Cộng vào tổng

**Tài sản trong gói:** `private/bt-0953/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 954: Văn bản: ngoặc tròn cân bằng

Bỏ qua mọi byte ngoài ( và ). In 1 nếu chuỗi ngoặc cân bằng, ngược lại 0. Chuỗi không có ngoặc là cân bằng.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số 0 hoặc 1. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Tăng khi mở, giảm khi đóng
2. Ghi lỗi nếu tiền tố âm
3. Hợp lệ nếu không lỗi và số dư bằng 0

**Tài sản trong gói:** `private/bt-0954/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 955: Văn bản: đối xứng chữ và số

Chỉ giữ chữ cái ASCII và chữ số; đổi chữ hoa thành thường. Kiểm tra chuỗi còn lại có đối xứng không. Chuỗi rỗng là đối xứng.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số 0 hoặc 1. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Lọc chữ và số, đổi thường
2. So sánh cặp đối xứng
3. In kết quả

**Tài sản trong gói:** `private/bt-0955/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 956: Văn bản: ký tự xuất hiện nhiều nhất

Tính tần suất byte ASCII lớn nhất, kể cả dấu cách. Chuỗi rỗng cho 0.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Khởi tạo bảng đếm
2. Tăng tần suất từng byte
3. Giữ tần suất lớn nhất

**Tài sản trong gói:** `private/bt-0956/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 957: Văn bản: vị trí ký tự duy nhất đầu tiên

Tìm byte xuất hiện đúng một lần có vị trí nhỏ nhất. Dấu cách cũng là byte.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Vị trí 1-based; 0 nếu không có. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Đếm tần suất
2. Duyệt lại từ trái
3. In vị trí duy nhất đầu tiên

**Tài sản trong gói:** `private/bt-0957/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 958: Văn bản: số nhóm ký tự liên tiếp

Đếm số nhóm tối đa gồm cùng một byte liên tiếp. Chuỗi rỗng có 0 nhóm.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Duyệt chuỗi
2. Tăng số nhóm khi khác byte trước
3. In số nhóm

**Tài sản trong gói:** `private/bt-0958/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 959: Văn bản: đoạn không lặp ký tự

Tìm độ dài đoạn con liên tiếp dài nhất không có byte lặp. Tính cả dấu cách; chuỗi rỗng cho 0.

**Input:** Một dòng ASCII có thể rỗng, có thể chứa dấu cách đầu/cuối. Dấu xuống dòng không thuộc chuỗi.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 0 <= độ dài <= 200; mỗi byte thuộc ASCII in được 32..126. Chỉ xử lý byte ASCII, không Unicode.

### Ví dụ 1

Input:
```text

```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
a
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Dùng cửa sổ không lặp
2. Dời đầu qua vị trí lặp gần nhất
3. Giữ độ dài lớn nhất

**Tài sản trong gói:** `private/bt-0959/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 960: Bản đồ: số ô hoạt động

Đếm số ô có giá trị 1.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Duyệt mọi ô
2. Cộng giá trị nhị phân
3. In số ô

**Tài sản trong gói:** `private/bt-0960/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 961: Bản đồ: số ô biên hoạt động

Đếm ô 1 nằm trên biên ngoài. Một ô chỉ được đếm một lần kể cả khi r hoặc c bằng 1.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Duyệt ô
2. Kiểm tra thuộc ít nhất một cạnh ngoài
3. Đếm một lần

**Tài sản trong gói:** `private/bt-0961/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 962: Bản đồ: chu vi vùng hoạt động

Mỗi ô 1 là hình vuông cạnh 1. Tính tổng số cạnh tiếp giáp ô 0 hoặc bên ngoài bản đồ.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
4
```

**Gợi ý thiết kế:**
1. Với mỗi ô 1 xét bốn cạnh
2. Đếm cạnh ngoài hoặc giáp 0
3. In tổng chu vi

**Tài sản trong gói:** `private/bt-0962/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 963: Bản đồ: hàng hoạt động nhất

Tìm hàng có nhiều ô 1 nhất. Nếu hòa, chọn hàng có chỉ số nhỏ nhất.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên là chỉ số hàng. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Tính tổng từng hàng
2. Chỉ cập nhật khi lớn hơn
3. In hàng đầu đạt cực đại

**Tài sản trong gói:** `private/bt-0963/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 964: Bản đồ: cột hoạt động nhất

Tìm cột có nhiều ô 1 nhất; hòa chọn cột nhỏ nhất.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên là chỉ số cột. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Tính tổng từng cột
2. Giữ cột đầu có tổng cao nhất
3. In chỉ số

**Tài sản trong gói:** `private/bt-0964/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 965: Bản đồ: ô hoạt động cô lập

Đếm ô 1 không có hàng xóm 1 qua cạnh.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Xét từng ô 1
2. Kiểm tra không có hàng xóm 1 hợp lệ
3. Đếm ô cô lập

**Tài sản trong gói:** `private/bt-0965/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 966: Bản đồ: số vùng liên thông

Đếm thành phần liên thông của các ô 1 theo bốn hướng.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Tìm ô 1 chưa thăm
2. BFS đánh dấu cả vùng
3. Tăng số vùng

**Tài sản trong gói:** `private/bt-0966/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 967: Bản đồ: vùng lớn nhất

Tính số ô của thành phần liên thông 1 lớn nhất; không có ô 1 thì in 0.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. BFS từng vùng
2. Đếm kích thước vùng
3. Giữ kích thước lớn nhất

**Tài sản trong gói:** `private/bt-0967/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 968: Bản đồ: khối vuông 2x2

Đếm các khối 2x2 mà cả bốn ô đều bằng 1. Các khối được phép chồng lấn.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt góc trên trái hợp lệ
2. Kiểm tra bốn ô
3. Đếm khối

**Tài sản trong gói:** `private/bt-0968/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 969: Bản đồ: đường đi ngắn nhất

Đi từ ô (1,1) đến (r,c), chỉ qua ô 1, mỗi bước qua cạnh tốn 1.

**Input:** Dòng đầu r c; tiếp theo r dòng, mỗi dòng c số 0 hoặc 1.

**Output:** Số bước ít nhất; -1 nếu không đi được. Bắt đầu trùng đích trên ô 1 cho 0. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= r,c <= 10. Tọa độ hàng/cột 1-based. Kề nhau chỉ qua cạnh, không qua góc.

### Ví dụ 1

Input:
```text
1 1
0
```
Output:
```text
-1
```
### Ví dụ 2

Input:
```text
1 1
1
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Nếu ô đầu bị chặn thì không có đường
2. BFS các ô đi được và lưu khoảng cách
3. In khoảng cách đích hoặc -1

**Tài sản trong gói:** `private/bt-0969/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 970: Giải đấu: tổng điểm

Tính tổng score của tất cả thí sinh.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
299
```

**Gợi ý thiết kế:**
1. Đọc bản ghi
2. Cộng điểm
3. In tổng

**Tài sản trong gói:** `private/bt-0970/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 971: Giải đấu: đếm đạt chuẩn

Đếm thí sinh có score >= 50.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
3
```

**Gợi ý thiết kế:**
1. Duyệt bản ghi
2. Kiểm tra điểm ít nhất 50
3. Đếm

**Tài sản trong gói:** `private/bt-0971/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 972: Giải đấu: nhà vô địch

Chọn điểm cao nhất; hòa chọn time nhỏ nhất; còn hòa chọn id nhỏ nhất.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên là id. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Khởi tạo ứng viên đầu
2. So sánh theo ba tiêu chí
3. In id tốt nhất

**Tài sản trong gói:** `private/bt-0972/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 973: Giải đấu: thứ hạng đầy đủ

Sắp xếp theo score giảm, time tăng, id tăng.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** In n rồi n id theo thứ tự xếp hạng. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
1
1
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
3
1
2
3
```

**Gợi ý thiết kế:**
1. Sắp theo ba khóa
2. Giữ toàn bộ trường cùng bản ghi
3. In danh sách id

**Tài sản trong gói:** `private/bt-0973/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 974: Giải đấu: trung bình điểm làm tròn xuống

Tính floor(tổng score / n).

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
99
```

**Gợi ý thiết kế:**
1. Cộng điểm
2. Chia nguyên cho số bản ghi
3. In kết quả

**Tài sản trong gói:** `private/bt-0974/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 975: Giải đấu: số mức điểm khác nhau

Đếm số giá trị score phân biệt.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
2
```

**Gợi ý thiết kế:**
1. Dùng bảng đánh dấu điểm
2. Đếm điểm chưa thấy
3. In số mức

**Tài sản trong gói:** `private/bt-0975/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 976: Giải đấu: cặp đồng điểm

Đếm cặp thí sinh khác nhau có cùng score; mỗi cặp không thứ tự tính một lần.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Duyệt cặp i nhỏ hơn j
2. So sánh điểm
3. Đếm cặp

**Tài sản trong gói:** `private/bt-0976/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 977: Giải đấu: thí sinh nhanh nhất

Chọn time nhỏ nhất, hòa chọn id nhỏ nhất; không xét score.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên là id. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
3
```

**Gợi ý thiết kế:**
1. Khởi tạo ứng viên
2. So thời gian rồi id
3. In id

**Tài sản trong gói:** `private/bt-0977/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 978: Giải đấu: thống kê nhóm điểm

Chia score thành [0,49], [50,79], [80,100].

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Ba số nguyên là số thí sinh từng nhóm theo thứ tự. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
1
0
0
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
0
0
3
```

**Gợi ý thiết kế:**
1. Xác định nhóm theo hai mốc
2. Tăng bộ đếm tương ứng
3. In ba bộ đếm

**Tài sản trong gói:** `private/bt-0978/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 979: Giải đấu: số thí sinh không bị trội

Một thí sinh bị trội nếu tồn tại người khác có score >= và time <=, với ít nhất một bất đẳng thức nghiêm ngặt. Đếm người không bị trội.

**Input:** Dòng đầu n; n dòng sau gồm id score time.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; id nguyên dương khác nhau, <= 10000; 0 <= score <= 100; 0 <= time <= 1000.

### Ví dụ 1

Input:
```text
1
1 0 0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
3
2 100 10
1 100 10
3 99 1
```
Output:
```text
3
```

**Gợi ý thiết kế:**
1. Xét từng thí sinh
2. Tìm người trội theo hai tiêu chí
3. Đếm nếu không tìm thấy

**Tài sản trong gói:** `private/bt-0979/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 980: Robot: tọa độ cuối

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Tính tọa độ sau toàn bộ lệnh.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Hai số nguyên x y. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
0
1
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
0
```

**Gợi ý thiết kế:**
1. Khởi tạo vị trí và hướng
2. Mô phỏng từng lệnh
3. In tọa độ

**Tài sản trong gói:** `private/bt-0980/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 981: Robot: hướng cuối

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Mã hướng Bắc=0, Đông=1, Nam=2, Tây=3.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên 0..3. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
3
```

**Gợi ý thiết kế:**
1. Khởi tạo hướng Bắc
2. Cập nhật modulo 4 khi quay
3. In mã hướng

**Tài sản trong gói:** `private/bt-0981/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 982: Robot: khoảng cách về gốc

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Tính khoảng cách Manhattan từ vị trí cuối đến gốc.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên |x|+|y|. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Mô phỏng vị trí
2. Lấy trị tuyệt đối hai tọa độ
3. Cộng và in

**Tài sản trong gói:** `private/bt-0982/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 983: Robot: tổng bước tiến

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Đếm số lệnh F, không tính lệnh quay.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt lệnh
2. Đếm F
3. In số bước

**Tài sản trong gói:** `private/bt-0983/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 984: Robot: diện tích khung bao

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Lấy min/max x,y của các vị trí đã ghé, kể cả gốc. Tính (maxx-minx)*(maxy-miny). Đây là diện tích hình chữ nhật, không cộng 1.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Khởi tạo bốn biên bằng 0
2. Cập nhật biên sau bước tiến
3. Nhân chiều rộng và cao

**Tài sản trong gói:** `private/bt-0984/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 985: Robot: số vị trí khác nhau

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Đếm tọa độ phân biệt robot từng đứng, kể cả gốc. Quay tại chỗ không tạo vị trí mới.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên dương. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
2
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Lưu gốc trong tập vị trí
2. Sau F kiểm tra tọa độ đã có chưa
3. Thêm nếu mới và in kích thước

**Tài sản trong gói:** `private/bt-0985/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 986: Robot: lần đầu trở lại gốc

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Tìm chỉ số lệnh F đầu tiên đưa robot về (0,0) sau ít nhất một bước tiến. Lệnh quay tại gốc không tính.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Chỉ số lệnh 1-based; 0 nếu không có. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Mô phỏng theo chỉ số lệnh
2. Chỉ xét sau F
3. Ghi lần đầu về gốc

**Tài sản trong gói:** `private/bt-0986/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 987: Robot: khoảng cách xa nhất

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Tìm khoảng cách Manhattan lớn nhất từng đạt, kể cả gốc.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Mô phỏng bước tiến
2. Tính khoảng cách hiện tại
3. Giữ khoảng cách lớn nhất

**Tài sản trong gói:** `private/bt-0987/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 988: Robot: số bước ghé lại

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Đếm bước F có điểm đến đã từng ghé trước đó, kể cả gốc. Một điểm ghé lại nhiều lần được tính nhiều bước.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Lưu các điểm đã ghé
2. Sau F kiểm tra điểm cũ
3. Đếm bước quay lại

**Tài sản trong gói:** `private/bt-0988/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 989: Robot: bước tiến liên tiếp dài nhất

Robot bắt đầu tại (0,0), hướng Bắc. L quay trái 90 độ, R quay phải 90 độ, F tiến 1 ô. Tìm số lệnh F liên tiếp dài nhất; L hoặc R ngắt chuỗi.

**Input:** Một dòng không rỗng chỉ gồm F, L, R.

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= số lệnh <= 200. Trục x tăng về Đông, y tăng về Bắc. Quay không đổi vị trí.

### Ví dụ 1

Input:
```text
F
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
L
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt lệnh
2. Tăng chuỗi F hoặc reset
3. Giữ dài nhất

**Tài sản trong gói:** `private/bt-0989/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 990: Thuật toán: đếm nghịch thế

Đếm cặp chỉ số i<j có a[i]>a[j]. Hai giá trị bằng nhau không tạo nghịch thế.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Duyệt cặp có thứ tự chỉ số
2. So sánh nghiêm ngặt
3. Đếm

**Tài sản trong gói:** `private/bt-0990/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 991: Thuật toán: dãy con tăng dài nhất

Tìm độ dài dãy con tăng nghiêm ngặt; các phần tử không cần liên tiếp nhưng giữ thứ tự.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên dương. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. dp tại mỗi vị trí bắt đầu bằng 1
2. Nối từ phần tử nhỏ hơn ở trước
3. Lấy dp lớn nhất

**Tài sản trong gói:** `private/bt-0991/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 992: Thuật toán: tổng không chọn kề

Chọn một số vị trí không có hai vị trí kề nhau để tổng lớn nhất. Được phép không chọn vị trí nào, tổng 0.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Giữ tối ưu hai tiền tố trước
2. Chọn bỏ hoặc lấy phần tử hiện tại
3. Cập nhật và in tối ưu

**Tài sản trong gói:** `private/bt-0992/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 993: Thuật toán: phần tử đa số

Tìm giá trị xuất hiện nhiều hơn n/2 lần.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** In 1 rồi giá trị nếu tồn tại; chỉ in 0 nếu không có. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
1
0
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
1
1
```

**Gợi ý thiết kế:**
1. Bỏ phiếu chọn ứng viên
2. Đếm lại để xác minh
3. In cờ và giá trị nếu hợp lệ

**Tài sản trong gói:** `private/bt-0993/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 994: Thuật toán: đoạn tổng lớn nhất kèm vị trí

Tìm đoạn có tổng lớn nhất; hòa chọn đầu nhỏ nhất, còn hòa chọn cuối nhỏ nhất.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Ba số: tổng, đầu, cuối; chỉ số 1-based. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
1
1
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
1
1
1
```

**Gợi ý thiết kế:**
1. Duyệt đầu và cuối theo thứ tự tăng
2. Cập nhật chỉ khi tổng lớn hơn
3. In tổng và chỉ số đã giữ

**Tài sản trong gói:** `private/bt-0994/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 995: Thuật toán: tích vô hướng với dãy đảo

Tính tổng a[i]*a[n-1-i] với i từ 0 đến n-1. Cặp đối xứng được tính hai lần theo công thức.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên có thể âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Ghép mỗi phần tử với vị trí đảo
2. Nhân bằng số nguyên 64-bit
3. Cộng tất cả tích

**Tài sản trong gói:** `private/bt-0995/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 996: Thuật toán: đoạn có trung bình nguyên

Đếm đoạn có tổng chia hết cho độ dài; số âm cũng dùng điều kiện chia hết.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
1
```

**Gợi ý thiết kế:**
1. Chọn đầu đoạn
2. Cộng dồn khi mở rộng
3. Đếm nếu tổng chia hết độ dài

**Tài sản trong gói:** `private/bt-0996/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 997: Thuật toán: số dương nhỏ nhất còn thiếu

Tìm số nguyên dương nhỏ nhất không xuất hiện trong dãy.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên dương. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
1
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
2
```

**Gợi ý thiết kế:**
1. Đánh dấu giá trị từ 1 đến n+1
2. Tìm số đầu chưa đánh dấu
3. In số đó

**Tài sản trong gói:** `private/bt-0997/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 998: Thuật toán: cặp gần nhau nhất

Tìm min |a[i]-a[j]| với i<j. Nếu n=1, in -1.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
-1
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
-1
```

**Gợi ý thiết kế:**
1. Nếu chỉ một phần tử thì không có cặp
2. Sắp xếp tăng
3. Lấy chênh lệch kề nhỏ nhất

**Tài sản trong gói:** `private/bt-0998/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 999: Thuật toán: tổng chênh lệch mọi cặp

Tính tổng |a[i]-a[j]| trên mọi cặp i<j.

**Input:** Dòng đầu n; dòng sau n số nguyên a[i].

**Output:** Một số nguyên không âm. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 100; -1000000 <= a[i] <= 1000000. Mọi đoạn được nói đến đều không rỗng trừ khi ghi khác.

### Ví dụ 1

Input:
```text
1
0
```
Output:
```text
0
```
### Ví dụ 2

Input:
```text
1
1
```
Output:
```text
0
```

**Gợi ý thiết kế:**
1. Sắp xếp tăng
2. Dùng tổng tiền tố tính đóng góp mỗi phần tử
3. Cộng đóng góp và in

**Tài sản trong gói:** `private/bt-0999/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.

## Bài 1000: Tốt nghiệp tổng hợp: kho hàng có giao dịch

Quản lý n mặt hàng. Lệnh 1 i k nhập thêm k, in tồn mới. Lệnh 2 i k xuất k nếu đủ: cập nhật và in 1; không đủ: không thay đổi và in 0. Lệnh 3 i in tồn mặt hàng i. Lệnh 4 in tổng tồn kho. Mọi lệnh phải được xử lý theo thứ tự; xuất thất bại là nguyên tử, không được trừ một phần.

**Input:** Dòng đầu n q. Dòng sau n tồn kho ban đầu. q dòng lệnh theo mô tả.

**Output:** In đúng q số nguyên theo thứ tự lệnh; có thể mỗi dòng một số. Khoảng trắng ASCII được bỏ qua khi chấm, không được thêm token. Chấm theo token số; khoảng trắng ASCII linh hoạt, không thêm token.

**Giới hạn:** 1 <= n <= 30; 1 <= q <= 100; tồn ban đầu và k trong [0,1000]; 1 <= i <= n. Input luôn hợp lệ. Dùng số nguyên 64-bit cho tổng.

### Ví dụ 1

Input:
```text
1 6
0
2 1 1
1 1 5
2 1 5
3 1
4
2 1 0
```
Output:
```text
0
5
1
0
0
1
```
### Ví dụ 2

Input:
```text
2 4
2 3
4
2 2 4
3 2
4
```
Output:
```text
5
0
3
5
```

**Gợi ý thiết kế:**
1. Đọc tồn kho ban đầu
2. Đọc từng lệnh và phân loại
3. Nhập thì cộng; xuất thì kiểm tra đủ trước khi trừ
4. Truy vấn thì đọc tồn hoặc tính tổng
5. In một kết quả cho mỗi lệnh và lặp

**Tài sản trong gói:** `private/bt-1000/reference.c`, `flowchart.mmd`, `flowchart_nodes.json`, `spec.json` và các test. Flowchart là source control-flow của lời giải mẫu, chưa được render/duyệt.
