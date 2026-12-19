import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PrivateMediaCache} from '../src/infra/media/cache-core';
test('media cache deduplicates, bounds bytes and reauthorizes before reusing private content',async()=>{
 let now=0,calls=0,downloads=0,denied=false;const removed:string[]=[];
 const disk={async save(id:string){downloads++;return id;},async remove(uri:string){removed.push(uri);},async clear(){}};
 const cache=new PrivateMediaCache(disk,async()=>{calls++;if(denied)throw new Error('VIP required');return {url:'https://fixture',expiresIn:60,bytes:6,contentType:'audio/mp4'};},()=>now,10);
 await Promise.all([cache.get('a'),cache.get('a')]);assert.equal(downloads,1);assert.equal(calls,1);
 await cache.get('a');assert.equal(calls,1);
 now=60000;await cache.get('a');assert.equal(calls,2);assert.equal(downloads,1);
 await cache.get('b');assert.ok(removed.includes('a'));
 now=120000;denied=true;await assert.rejects(cache.get('b'),/VIP/);assert.ok(removed.includes('b'));
 await cache.close();await assert.rejects(cache.get('a'),/closed/);
});
test('logout discards a download that finishes after cache closure',async()=>{
 let finish!:(uri:string)=>void;let started!:()=>void;const ready=new Promise<void>(r=>started=r);const removed:string[]=[];
 const cache=new PrivateMediaCache({save:async()=>{started();return new Promise<string>(r=>finish=r);},remove:async uri=>{removed.push(uri);},clear:async()=>{}},async()=>({url:'https://fixture',expiresIn:60,bytes:1,contentType:'image/jpeg'}));
 const request=cache.get('a');await ready;await cache.close();finish('old-account-file');await assert.rejects(request,/closed/);assert.deepEqual(removed,['old-account-file']);
});
