/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
test('patched xcode UUID dependency retains build API compatibility', () => {
  const project = require('xcode').project('test.pbxproj');
  project.hash = { project: { objects: {} } };
  const id = project.generateUuid();
  assert.match(id,/^[A-F0-9]{24}$/);
});
