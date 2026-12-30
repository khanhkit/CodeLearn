export type ExecutionFeedback = {title:string;next:string;detail?:string};

export function feedbackForJob(state:string,result:Record<string,unknown>={}):ExecutionFeedback {
  const tests = typeof result.testsPassed === 'number' && typeof result.testsTotal === 'number'
    ? `${result.testsPassed}/${result.testsTotal} tests` : undefined;
  const error = typeof result.error === 'string' ? result.error : undefined;
  const score = typeof result.score === 'number' && typeof result.scoreTotal === 'number'
    ? `${result.score}/${result.scoreTotal} điểm${typeof result.rubricVersion==='string'?' · rubric v'+result.rubricVersion:''}` : undefined;
  const criteria = Array.isArray(result.criteria) ? result.criteria.map(item => {
    if(!item||typeof item!=='object')return undefined;
    const criterion=item as Record<string,unknown>;
    return typeof criterion.label==='string'&&typeof criterion.score==='number'&&typeof criterion.points==='number'
      ? `${criterion.label}: ${criterion.score}/${criterion.points}` : undefined;
  }).filter((item):item is string=>Boolean(item)).join('; ') : undefined;
  const summary = [tests,score,criteria].filter(Boolean).join(' · ') || undefined;
  switch(state) {
    case 'QUEUED': return {title:'Đang chờ sandbox',next:'Job đang ở hàng đợi. Bạn có thể chờ hoặc cập nhật trạng thái.'};
    case 'RUNNING': return {title:'Sandbox đang chạy',next:'Chương trình đang được thực thi trong môi trường riêng.'};
    case 'ACCEPTED': return {title:'Đã chấp nhận',next:'Tất cả test của phiên bản bài này đã qua. Đây là bằng chứng cho lần Submit này.',detail:summary};
    case 'WRONG_ANSWER': return {title:'Kết quả chưa khớp',next:'So sánh output với ví dụ công khai; kiểm tra định dạng và các trường hợp biên. Hidden test input/output không được tiết lộ.',detail:summary};
    case 'COMPILE_ERROR': return {title:'Không biên dịch được',next:'Đọc compiler output bên dưới. Kiểm tra cú pháp, dấu ngoặc, dấu chấm phẩy, tên biến và kiểu dữ liệu; chỉ dựa vào vị trí nếu compiler thực sự cung cấp.',detail:error};
    case 'RUNTIME_ERROR': return {title:'Chương trình gặp lỗi khi chạy',next:'Đối chiếu stderr và input. Kiểm tra chỉ số mảng, con trỏ, phép chia cho 0 và vòng đời biến.',detail:error};
    case 'TIME_LIMIT_EXCEEDED': return {title:'Vượt giới hạn thời gian',next:'Kiểm tra điều kiện dừng, số vòng lặp và phần tính toán bị lặp lại. Run/Submit bị timeout không chứng minh thuật toán sai.',detail:error};
    case 'SYSTEM_FAILED': return {title:'Sandbox gặp lỗi hệ thống',next:'Không thể kết luận code đúng hay sai từ kết quả này. Thử lại khi sandbox/provider đã phục hồi.',detail:error?executionErrorMessage(error):undefined};
    case 'REJECTED': return {title:'Sandbox từ chối job',next:'Runner không nhận job. Không có kết luận về tính đúng đắn của chương trình.',detail:error?executionErrorMessage(error):undefined};
    case 'FINISHED': return {title:'Run đã hoàn tất',next:'Đọc stdout, stderr và exit code. Run không phải là điểm hoàn thành bài tập.',detail:typeof result.exitCode==='number'?`Exit code: ${result.exitCode}`:undefined};
    default: return {title:'Trạng thái chưa xác định',next:'Không tự suy luận kết quả. Cập nhật trạng thái hoặc kiểm tra mã lỗi.',detail:error};
  }
}

export function executionErrorMessage(error:unknown):string {
  const message=String(error);
  if(message.includes('EXECUTION_DISABLED')||message.includes('JUDGE0_NOT_CONFIGURED'))
    return 'Sandbox chưa được bật hoặc cấu hình trong môi trường này. Code chưa được gửi đi.';
  if(message.includes('EXECUTION_QUEUE_FULL')||message.includes('QUEUE_FULL'))
    return 'Sandbox đang đạt giới hạn job đồng thời. Yêu cầu chưa được gửi; hãy thử lại sau khi có chỗ trống.';
  if(message.includes('RUNNER_SUBMISSION_UNCONFIRMED'))
    return 'Provider không xác nhận đã nhận job. Không có kết quả đáng tin cậy; hệ thống không tự gửi lại để tránh chạy trùng.';
  if(message.includes('RUNNER_JOB_TIMEOUT'))
    return 'Job đã quá thời hạn theo dõi 10 phút. Kết quả không còn được xác nhận; hãy kiểm tra trạng thái provider trước khi gửi lại.';
  if(message.includes('RUNNER_INVALID_RESPONSE'))
    return 'Sandbox trả về dữ liệu không hợp lệ. Không thể kết luận code đúng hay sai từ lỗi này.';
  if(message.includes('RUNNER_REJECTED'))
    return 'Sandbox từ chối yêu cầu; code chưa được chấm. Hãy kiểm tra cấu hình provider.';
  if(message.includes('RUNNER_UNAVAILABLE'))
    return 'Sandbox/provider chưa sẵn sàng. Không thể kết luận code đúng hay sai từ lỗi này.';
  if(message.includes('TEST_SUITE_NOT_CONFIGURED')||message.includes('TEST_SUITE_INVALID'))
    return 'Bài này chưa có bộ hidden tests hợp lệ đã được duyệt; Submit hiện chưa khả dụng.';
  if(message.includes('PROBLEM_VERSION_RETIRED'))
    return 'Phiên bản bài tập này không còn khả dụng. Hãy mở phiên bản đang được phát hành.';
  if(message.includes('SOURCE_INVALID_OR_TOO_LARGE')||message.includes('STDIN_TOO_LARGE'))
    return 'Source hoặc stdin vượt giới hạn 32 KiB. Hãy rút gọn nội dung rồi thử lại.';
  if(message.includes('IDEMPOTENCY_CONFLICT'))
    return 'Yêu cầu này đã được dùng với nội dung khác. Hãy tạo một lần Run/Submit mới.';
  if(message.includes('429')||message.includes('RATE_LIMIT'))
    return 'Bạn gửi yêu cầu quá nhanh. Hãy chờ một chút rồi thử lại.';
  return message;
}