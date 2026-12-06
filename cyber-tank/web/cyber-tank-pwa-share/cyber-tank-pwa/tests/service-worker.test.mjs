import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
const template=await fs.readFile(new URL('../scripts/sw-template.js',import.meta.url),'utf8');
function fixture(fetchFn){
  const handlers={},stores=new Map(),deleted=[],flags={};
  const context={URL,Request,Response,Set,Promise,Error,fetch:fetchFn,caches:{
    async open(key){if(!stores.has(key))stores.set(key,new Map());const store=stores.get(key);return {async put(key,r){store.set(typeof key==='string'?key:key.url,r)},async match(key){return store.get(typeof key==='string'?key:key.url)}}},
    async keys(){return [...stores.keys()]},async delete(key){deleted.push(key);return stores.delete(key)}
  },self:{location:{href:'https://example.test/island/sw.js'},clients:{async claim(){flags.claimed=true}},skipWaiting(){flags.skip=true},addEventListener(type,fn){handlers[type]=fn}}};
  vm.runInNewContext(template.replace('__VERSION__','test').replace('__ASSETS__',JSON.stringify(['./index.html','./assets/main.js'])),context);
  return {handlers,stores,deleted,flags,async install(){let work;handlers.install({waitUntil(p){work=p}});await work},async activate(){let work;handlers.activate({waitUntil(p){work=p}});await work}};
}
test('offline shell loads after install; API, POST, cross-origin and query navigation are untouched',async()=>{
  let offline=false;const f=fixture(async request=>{if(offline)throw Error('offline');const url=typeof request==='string'?request:request.url;return new Response(url.endsWith('.js')?'export{}':'<main>island</main>',{headers:{'content-type':url.endsWith('.js')?'application/javascript':'text/html'}})});
  await f.install();offline=true;let response;f.handlers.fetch({request:{url:'https://example.test/island/',mode:'navigate',method:'GET'},respondWith(p){response=p}});assert.match(await (await response).text(),/island/);
  for(const request of [{url:'https://example.test/api/chat',method:'GET'},{url:'https://other.test/island/',method:'GET'},{url:'https://example.test/island/',method:'POST'},{url:'https://example.test/island/?auth=x',method:'GET',mode:'navigate'}]){
    let intercepted=false;f.handlers.fetch({request,respondWith(){intercepted=true}});assert.equal(intercepted,false);
  }
});
test('authentication HTML is not cached as a JavaScript asset',async()=>{
  const f=fixture(async()=>new Response('<html>sign in</html>',{headers:{'content-type':'text/html'}}));await assert.rejects(f.install(),/Invalid script/);assert.equal(f.stores.size,0);
});
test('activation removes only old app caches and update activation requires explicit message',async()=>{
  const f=fixture(async()=>new Response('ok'));f.stores.set('unrelated-cache',new Map());f.stores.set('cyber-tank-pwa-/island/-old',new Map());await f.activate();assert.equal(f.stores.has('unrelated-cache'),true);assert.equal(f.stores.has('cyber-tank-pwa-/island/-old'),false);assert.equal(f.flags.claimed,true);assert.equal(f.flags.skip,undefined);f.handlers.message({data:{type:'SKIP_WAITING'}});assert.equal(f.flags.skip,true);
});
