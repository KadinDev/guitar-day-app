/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccountPersister } from '../src/infra/cache/persister';
import { CACHE, cacheKey, canPersist } from '../src/infra/cache/policy';
const client = { timestamp: Date.now(), buster: CACHE.version, clientState: { queries: [], mutations: [] } };
test('cache is isolated by account and cannot persist credentials or VIP', async () => {
  assert.notEqual(cacheKey('alice'),cacheKey('bob'));
  assert.equal(canPersist(['alice','practice-summary'],'alice'),true);
  for (const key of [['alice','access'],['alice','session'],['bob','practice-summary']]) assert.equal(canPersist(key,'alice'),false);
  const map = new Map<string,string>();
  const storage = { getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string,v: string) => { map.set(k,v); }, removeItem: async (k: string) => { map.delete(k); } };
  const a = createAccountPersister(storage,'alice');
  const b = createAccountPersister(storage,'bob');
  await a.persister.persistClient(client);
  assert.deepEqual(await a.persister.restoreClient(),client);
  assert.equal(await b.persister.restoreClient(),undefined);
  await a.close(); await a.persister.persistClient(client);
  assert.equal(map.has(cacheKey('alice')),false,'late write after logout must not recreate cache');
  map.set(cacheKey('bob'),'{broken');
  assert.equal(await b.persister.restoreClient(),undefined);
});
test('logout waits for in-flight storage writes before removing data', async () => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let value: string | null = null;
  let started!: () => void;
  const start = new Promise<void>(resolve => { started = resolve; });
  const a = createAccountPersister({ getItem: async () => value,
    setItem: async (_k,v) => { started(); await gate; value=v; }, removeItem: async () => { value=null; } },'alice');
  const write = a.persister.persistClient(client);
  await start;
  const close = a.close();
  release(); await write; await close;
  assert.equal(value,null);
});
