import { test } from 'node:test';
import assert from 'node:assert/strict';
import { queuedPatch, claimable, sendingNow, claimPatch, releasePatch, failPatch, owns, pickNext, summarize, CLAIM_TTL, PAPER_GRACE, MAX_TRIES } from '../src/tutor/queue.js';
import { bankItems, inBank } from '../src/pages/bank-items.js';

const NOW = 1_800_000_000_000;
const q = (extra = {}) => queuedPatch({ kind: 'grade', ...extra }, { now: NOW - 1000, device: 'laptop', id: 'x' }).queued;

test('a claim is exclusive until it lapses; its owner may claim again', () => {
  const open = q();
  assert.equal(claimable(open, { now: NOW, by: 'a.1' }), true);
  const taken = claimPatch(open, 'a.1', NOW).queued;
  assert.equal(owns(taken, 'a.1'), true);
  assert.equal(claimable(taken, { now: NOW + 1000, by: 'b.1' }), false, 'another page waits');
  assert.equal(claimable(taken, { now: NOW + 1000 }), false, 'the runner waits');
  assert.equal(claimable(taken, { now: NOW + 1000, by: 'a.1' }), true);
  assert.equal(sendingNow(taken, NOW + 1000), true);
  // the page that claimed it went away mid-send: after the TTL anyone may take it
  assert.equal(claimable(taken, { now: NOW + CLAIM_TTL + 1, by: 'b.1' }), true);
  assert.equal(sendingNow(taken, NOW + CLAIM_TTL + 1), false);
  assert.equal(claimable(releasePatch(taken).queued, { now: NOW + 1, by: 'b.1' }), true);
  assert.equal(claimable(null, { now: NOW }), false);
  assert.equal(claimable({ at: NOW }, { now: NOW }), false, 'no kind: nothing queued');
});

test('queuing clears an earlier reply and starts unclaimed', () => {
  const patch = queuedPatch({ kind: 'explain' }, { now: NOW, device: 'phone' });
  assert.equal(patch.returned, null);
  assert.equal(patch.queued.kind, 'explain');
  assert.equal(patch.queued.claim, null);
  assert.equal(patch.queued.device, 'phone');
  assert.equal(patch.queued.at, NOW);
  assert.ok(patch.queued.id);
});

test('a send refused for another reason is retried, then given up with the error', () => {
  let cur = q();
  for (let i = 1; i < MAX_TRIES; i++) {
    const p = failPatch(cur, 'too big', NOW);
    assert.equal(p.queued.tries, i);
    assert.equal(p.queued.claim, null);
    cur = p.queued;
  }
  const last = failPatch(cur, 'too big', NOW);
  assert.equal(last.queued, null);
  assert.deepEqual(last.returned, { kind: 'grade', at: NOW, error: 'too big' });
});

test('the next check is the oldest one free to send', () => {
  const entries = [
    ['wo:a/1', { queued: { ...q(), at: NOW - 500 } }],
    ['cp:a/2', { queued: { ...q({ kind: 'explain' }), at: NOW - 900 } }],
    ['pt:x', { queued: { ...q({ kind: 'practice' }), at: NOW - 2000, claim: { by: 'other.1', at: NOW - 10 } } }],
    ['wo:a/3', { status: 'banked' }],
    ['wo:a/4', { returned: { kind: 'grade', at: NOW } }],
  ];
  assert.equal(pickNext(entries, { now: NOW }).key, 'cp:a/2', 'the claimed one is someone else\u2019s');
  assert.equal(pickNext(entries, { now: NOW, skip: new Set(['cp:a/2']) }).key, 'wo:a/1');
  assert.equal(pickNext(entries, { now: NOW, skip: new Set(['cp:a/2', 'wo:a/1']) }), null);
  // its claim lapsed: it is the oldest again
  assert.equal(pickNext(entries, { now: NOW + CLAIM_TTL }).key, 'pt:x');
});

test('a check with paper queued on another device waits for that device\u2019s ink, then goes from anywhere', () => {
  const entries = [['wo:a/1', { queued: { ...q({ paper: true }), device: 'tablet', at: NOW - 1000 } }]];
  assert.equal(pickNext(entries, { now: NOW, device: 'laptop' }), null);
  assert.equal(pickNext(entries, { now: NOW, device: 'tablet' }).key, 'wo:a/1');
  assert.equal(pickNext(entries, { now: NOW + PAPER_GRACE, device: 'laptop' }).key, 'wo:a/1');
  const plain = [['wo:a/1', { queued: { ...q({ paper: false }), device: 'tablet' } }]];
  assert.equal(pickNext(plain, { now: NOW, device: 'laptop' }).key, 'wo:a/1');
});

test('the status counts queued, being sent and come back', () => {
  const entries = [
    ['wo:a/1', { queued: q() }],
    ['cp:a/2', { queued: { ...q({ kind: 'explain' }), claim: { by: 'p.1', at: NOW - 5 } } }],
    ['pt:x', { returned: { kind: 'practice', at: NOW, verdict: 'correct' } }],
    ['wo:a/3', { status: 'solved' }],
  ];
  assert.deepEqual(summarize(entries, { now: NOW }), { queued: 2, sending: 1, returned: 1 });
  assert.deepEqual(summarize([], { now: NOW }), { queued: 0, sending: 0, returned: 0 });
});

test('the bank lists queued and returned checks whatever their status, the review\u2019s included', () => {
  const data = {
    'wo:charge/w1': { status: 'banked' },
    'wo:charge/w2': { status: 'solved', queued: q() },
    'wo:charge/w3': { status: 'solved' },
    'cp:charge/e1': { status: 'passed', compared: true, returned: { kind: 'explain', at: NOW } },
    'cp:charge/e2': { status: 'passed' },
    'wo:review/fields/r1': { status: 'open', queued: q() },
    'pt:review.fields.q3': { queued: q({ kind: 'practice' }) },
    'pt:review.fields.q4': { chat: { thread: 't' } },
    'wo:gone/w9': { status: 'banked' },
  };
  const store = { entries: (prefix) => Object.entries(data).filter(([k]) => k.startsWith(prefix)) };
  const course = { units: [{ lectures: [{ id: 'charge' }] }], review: { sections: [{ id: 'fields' }] } };
  const items = bankItems(store, course);
  const keys = items.map((it) => it.storeKey).sort();
  assert.deepEqual(keys, ['cp:charge/e1', 'pt:review.fields.q3', 'wo:charge/w1', 'wo:charge/w2', 'wo:review/fields/r1']);
  const pt = items.find((it) => it.kind === 'practice');
  assert.equal(pt.lecture, 'review');
  assert.equal(pt.beat, 'review.fields.q3');
  assert.equal(pt.queued, true);
  const r = items.find((it) => it.storeKey === 'wo:review/fields/r1');
  assert.equal(r.lecture, 'review');
  assert.equal(r.beat, 'fields/r1');
  assert.equal(items.find((it) => it.storeKey === 'cp:charge/e1').returned, true);
  // a course without a review keeps none of the review's
  assert.equal(bankItems(store, { units: course.units }).some((it) => it.lecture === 'review'), false);
  assert.equal(inBank('workout', { status: 'solved', queued: null, returned: null }), false);
  assert.equal(inBank('practice', { queued: q({ kind: 'practice-chat' }) }), true);
});
