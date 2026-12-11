'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { issueCookie, verifyCookie, timingEqual } = require('../src/lib/admin-auth');

const TOKEN = 'test-admin-token';

test('freshly issued cookie verifies', () => {
  assert.equal(verifyCookie(TOKEN, issueCookie(TOKEN, 3600)), true);
});

test('expired cookie replay is rejected server-side', () => {
  const cookie = issueCookie(TOKEN, 3600);
  const past = Math.floor(Date.now() / 1000) + 3601; // "now" after expiry
  assert.equal(verifyCookie(TOKEN, cookie, past), false);
  // A cookie that was issued already-expired never verifies.
  assert.equal(verifyCookie(TOKEN, issueCookie(TOKEN, -1)), false);
});

test('tampered or foreign cookies are rejected', () => {
  const cookie = issueCookie(TOKEN, 3600);
  const [exp, sig] = cookie.split('.');
  // Extending the expiry without re-signing breaks the signature.
  assert.equal(verifyCookie(TOKEN, `${Number(exp) + 9999}.${sig}`), false);
  // A cookie signed with a different (e.g. rotated) token is invalid.
  assert.equal(verifyCookie(TOKEN, issueCookie('other-token', 3600)), false);
  // Garbage shapes never verify.
  for (const bad of ['', 'x', '.', `${exp}.`, 'NaN.deadbeef', null, undefined]) {
    assert.equal(verifyCookie(TOKEN, bad), false);
  }
});

test('timingEqual compares values of differing lengths safely', () => {
  assert.equal(timingEqual('abc', 'abc'), true);
  assert.equal(timingEqual('abc', 'abcd'), false);
});
