import {test} from 'node:test';
import assert from 'node:assert/strict';
import {holidays} from '../utils/holiday.js';
import {workday} from '../utils/rules.js';

test('first validated source wins and cancels remaining requests', async t => {
  let cancelled = false;
  t.mock.method(globalThis, 'fetch', async (url, {signal}) => {
    if (url.includes('raw.githubusercontent')) return {ok:true, json:async()=>({year:2026, days:[]})};
    if (url.includes('cdn.jsdelivr')) return {ok:true, json:async()=>({year:2026, days:[{date:'2026-10-01',isOffDay:true}]})};
    return new Promise((resolve, reject) => signal.addEventListener('abort', () => {cancelled=true; reject(Error('aborted'));}));
  });
  const result = await holidays({}, [2026]);
  assert.equal(result[2026].days['2026-10-01'], false);
  assert.equal(cancelled, true);
});

test('offline retains cached data and suppresses retries for 24 hours', async t => {
  let requests=0;
  t.mock.method(globalThis, 'fetch', async () => {requests++; throw Error('offline');});
  const old={updatedAt:'2020-01-01',days:{'2026-10-01':false}};
  const result=await holidays({2026:old},[2026]);
  assert.deepEqual(result[2026],old);
  assert.equal(requests,3);
  const attemptedAt = result.attempts[2026];
  t.mock.method(Date, 'now', () => attemptedAt + 23 * 3600000);
  await holidays(result,[2026]);
  assert.equal(requests,3);
  t.mock.method(Date, 'now', () => attemptedAt + 86400000);
  await holidays(result,[2026]);
  assert.equal(requests,6);
});

test('fresh cache avoids requests and bundled holidays work offline', async t => {
  t.mock.method(globalThis, 'fetch', async()=>{throw Error('unexpected request');});
  const cached={updatedAt:new Date().toISOString(),days:{}};
  assert.deepEqual((await holidays({2026:cached},[2026]))[2026],cached);
  assert.equal(workday(new Date(2026,9,1),'cn_workday',{}),false);
});
