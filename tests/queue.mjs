import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {matchmaking} from '../online/queue.mjs';
const store=new DatabaseSync(':memory:');
store.exec(readFileSync(new URL('../online/schema.sql',import.meta.url),'utf8'));
const db={
 prepare(q){
  const stmt=store.prepare(q);
  return {bind:(...args)=>({
   first:()=>stmt.get(...args),run:()=>stmt.run(...args),all:()=>stmt.all(...args)
  })};
 },
 batch(batch){
  store.exec('BEGIN');
  try{const rows=batch.map(s=>({results:s.all()}));store.exec('COMMIT');return rows;}
  catch(e){store.exec('ROLLBACK');throw e;}
 }
};
async function call(id,action,options={}){
 const req=new Request('https://example.org/api/duel',{method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({ticket:id.repeat(32),action,version:2,...options})});
 return (await matchmaking(req,db)).json();
}
assert.deepEqual(await call('a','join'),{state:'waiting'});
assert.deepEqual(await call('a','join'),{state:'waiting'});
assert.deepEqual(await call('b','join'),{state:'paired',side:1});
assert.deepEqual(await call('a','poll'),{state:'paired',side:0});
assert.deepEqual(await call('c','join'),{state:'waiting'});
const frames=[[0,0,0,0,-1,-1,1],[1,1,1,1,-1,-1,1]];
assert.deepEqual(await call('a','play',{side:0,frames}),{state:'playing',frames:[]});
assert.deepEqual(await call('b','play',{side:1,frames:[]}),{state:'playing',frames});
assert.equal((await call('b','play',{side:0,frames})).state,'expired');
assert.ok((await call('b','play',{side:1,frames:[[0,999,1,1,-1,-1,0]]})).error);
assert.equal((await call('c','play',{side:0,frames})).state,'expired');
await call('a','leave');
assert.equal((await call('b','poll')).state,'expired');
store.exec('UPDATE queue SET active=0');
assert.equal((await call('d','join')).state,'waiting');
assert.equal((await call('c','poll')).state,'expired');
console.log('PASS public queue, ticket isolation, input relay, validation, cancellation and expiry');
