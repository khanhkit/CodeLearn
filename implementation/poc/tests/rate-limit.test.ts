import test from 'node:test';
import assert from 'node:assert/strict';
import {createRateLimiter} from '../apps/api/src/app.js';

test('rate limiter fails closed at capacity without evicting active buckets',()=>{
  const rate=createRateLimiter(2);
  rate('client-a',1,1000,0);
  rate('client-b',1,1000,0);
  assert.throws(()=>rate('client-c',1,1000,1),(error:any)=>error.statusCode===503&&error.message==='RATE_LIMIT_CAPACITY');
  assert.throws(()=>rate('client-a',1,1000,2),(error:any)=>error.statusCode===429&&error.message==='RATE_LIMIT');
});

test('rate limiter reclaims expired buckets before rejecting new keys',()=>{
  const rate=createRateLimiter(2);
  rate('expired-a',1,1000,0);
  rate('expired-b',1,1000,0);
  assert.doesNotThrow(()=>rate('new-client',1,1000,1000));
  assert.throws(()=>rate('new-client',1,1000,1001),(error:any)=>error.statusCode===429&&error.message==='RATE_LIMIT');
});
test('rate limiter counts requests within a fixed window instead of extending the window on every poll',()=>{
  const rate=createRateLimiter(2);
  rate('job-poll',2,1000,0);
  rate('job-poll',2,1000,650);
  assert.throws(()=>rate('job-poll',2,1000,900),(error:any)=>error.statusCode===429&&error.message==='RATE_LIMIT');
  assert.doesNotThrow(()=>rate('job-poll',2,1000,1000));
  rate('job-poll',2,1000,1100);
  assert.throws(()=>rate('job-poll',2,1000,1500),(error:any)=>error.statusCode===429&&error.message==='RATE_LIMIT');
});
