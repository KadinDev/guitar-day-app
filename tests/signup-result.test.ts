/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isExistingAccount } from '../src/infra/auth/signup-result';
test('mobile recognizes obfuscated and explicit duplicate signup responses', () => {
  assert.equal(isExistingAccount({ data: { user: { identities: [] }, session: null }, error: null }), true);
  assert.equal(isExistingAccount({ data: { user: null, session: null }, error: { code: 'user_already_exists' } }), true);
  assert.equal(isExistingAccount({ data: { user: { identities: [{ provider: 'email' }] }, session: null }, error: null }), false);
  assert.equal(isExistingAccount({ data: { user: {}, session: null }, error: null }), false);
});
