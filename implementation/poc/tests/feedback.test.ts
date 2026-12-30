import test from 'node:test';
import assert from 'node:assert/strict';
import {executionErrorMessage,feedbackForJob} from '../apps/web/src/feedback.js';

test('compile feedback points to actual compiler output without inventing a location',()=>{
  const f=feedbackForJob('COMPILE_ERROR',{compileOutput:'main.c:3: error: expected ;'});
  assert.equal(f.title,'Không biên dịch được');
  assert.match(f.next,/compiler output/);
  assert.equal(f.detail,undefined);
});

test('runtime feedback asks the learner to inspect stderr and input',()=>{
  const f=feedbackForJob('RUNTIME_ERROR',{error:'SIGSEGV'});
  assert.match(f.next,/stderr/);
  assert.equal(f.detail,'SIGSEGV');
});

test('wrong answer feedback gives aggregate evidence without hidden test disclosure',()=>{
  const f=feedbackForJob('WRONG_ANSWER',{testsPassed:2,testsTotal:5});
  assert.equal(f.detail,'2/5 tests');
  assert.match(f.next,/Hidden test input\/output không được tiết lộ/);
});

test('timeout feedback does not claim the algorithm is wrong',()=>{
  const f=feedbackForJob('TIME_LIMIT_EXCEEDED');
  assert.match(f.next,/không chứng minh thuật toán sai/);
});

test('system failure is not represented as a learner correctness result',()=>{
  const f=feedbackForJob('SYSTEM_FAILED',{error:'RUNNER_INVALID_RESPONSE'});
  assert.match(f.next,/Không thể kết luận code đúng hay sai/);
  assert.match(f.detail||'',/Sandbox trả về dữ liệu không hợp lệ/);assert.doesNotMatch(f.detail||'',/RUNNER_INVALID_RESPONSE/);
});

test('accepted means only the exact hidden-test suite passed',()=>{
  const f=feedbackForJob('ACCEPTED');
  assert.match(f.next,/phiên bản bài này/);
});

test('unknown provider states remain conservative',()=>{
  const f=feedbackForJob('NEW_PROVIDER_STATE');
  assert.match(f.title,/chưa xác định/);
});

test('successful Run is not represented as an accepted completion',()=>{
  const f=feedbackForJob('FINISHED',{exitCode:0});
  assert.equal(f.detail,'Exit code: 0');
  assert.match(f.next,/Run không phải/);
});

test('runner rejection is not represented as learner error',()=>{
  const f=feedbackForJob('REJECTED',{error:'RUNNER_REJECTED'});
  assert.match(f.next,/Không có kết luận về tính đúng đắn/);
});


test('disabled sandbox is described without implying code was executed',()=>{
  assert.match(executionErrorMessage('EXECUTION_DISABLED'),/Code chưa được gửi đi/);
});

test('queue pressure and provider failures are not described as wrong answers',()=>{
  assert.match(executionErrorMessage('EXECUTION_QUEUE_FULL'),/giới hạn job/);
  assert.match(executionErrorMessage('QUEUE_FULL'),/giới hạn job/);
  assert.match(executionErrorMessage('QUEUE_FULL'),/Yêu cầu chưa được gửi/);
  assert.match(executionErrorMessage('RUNNER_UNAVAILABLE'),/Không thể kết luận code đúng hay sai/);
  assert.match(executionErrorMessage('RUNNER_REJECTED'),/code chưa được chấm/);
});

test('invalid runner responses are not represented as learner mistakes',()=>{
  assert.match(executionErrorMessage('RUNNER_INVALID_RESPONSE'),/Không thể kết luận code đúng hay sai/);
});


test('execution admission explains a missing reviewed hidden-test suite',()=>{
  assert.match(executionErrorMessage('TEST_SUITE_NOT_CONFIGURED'),/Submit hiện chưa khả dụng/);
});

test('execution admission explains source and stdin byte limits',()=>{
  assert.match(executionErrorMessage('SOURCE_INVALID_OR_TOO_LARGE'),/32 KiB/);
  assert.match(executionErrorMessage('STDIN_TOO_LARGE'),/32 KiB/);
});

test('rate limits are presented as retryable rather than runner failures',()=>{
  assert.match(executionErrorMessage('RATE_LIMIT'),/thử lại/);
});


test('ambiguous provider submission is explained without claiming it was not executed',()=>{
  const feedback=feedbackForJob('SYSTEM_FAILED',{error:'RUNNER_SUBMISSION_UNCONFIRMED'});
  assert.match(feedback.detail||'',/không tự gửi lại để tránh chạy trùng/);
  assert.doesNotMatch(feedback.detail||'',/code chưa được gửi/);
});

test('hard job-age expiry is distinguished from a learner time-limit failure',()=>{
  const feedback=feedbackForJob('SYSTEM_FAILED',{error:'RUNNER_JOB_TIMEOUT'});
  assert.match(feedback.detail||'',/10 phút/);
});