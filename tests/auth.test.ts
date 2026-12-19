/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validEmail, validNewPassword, callbackDestination } from '../src/infra/auth/validation';
test('mobile validates credentials and restricts callback navigation', () => {
  assert.equal(validEmail('player@example.com'), true);
  assert.equal(validEmail('wrong email'), false);
  assert.equal(validNewPassword('long passphrase!', 'long passphrase!'), true);
  assert.equal(validNewPassword('short', 'short'), false);
  assert.equal(validNewPassword('long passphrase!', 'different'), false);
  assert.equal(callbackDestination('reset'), '/reset-password');
  assert.equal(callbackDestination('https://evil.example'), '/');
  assert.equal(callbackDestination(['reset','evil']), '/');
});
