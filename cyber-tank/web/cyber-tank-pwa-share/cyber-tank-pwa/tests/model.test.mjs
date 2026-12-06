import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,loadState,normalizeState,parseRoute,STORAGE_KEY} from '../src/model.js';
test('corrupt or inaccessible storage still opens a clean world',()=>{
  assert.deepEqual(loadState({getItem(){throw Error('blocked')}}),initialState());
  assert.deepEqual(loadState({getItem(){return '{broken'}}),initialState());
});
test('reset creates fresh independent arrays and nested records',()=>{
  const first=initialState();first.memories.push('雨天');first.chats.lin=[{text:'你好'}];
  const next=initialState();assert.deepEqual(next.memories,[]);assert.deepEqual(next.chats,{});
});
test('saved data normalization bounds values and rejects invalid message shapes',()=>{
  const result=normalizeState({brightness:900,theme:'bad',memories:['雨天',null],chats:{lin:[null,{text:'你好',self:true},{text:23}],attacker:[{text:'x'}]}});
  assert.equal(result.brightness,100);assert.equal(result.theme,'day');assert.deepEqual(result.memories,['雨天']);assert.deepEqual(result.chats.lin,[{text:'你好',self:true}]);assert.equal(result.chats.attacker,undefined);
});
test('old same-origin prototype migrates once, new storage takes priority',()=>{
  const store=new Map([['cybertank-v1',JSON.stringify({name:'老朋友',memories:['雨声']})]]);const storage={getItem:k=>store.get(k)||null};
  assert.equal(loadState(storage).name,'老朋友');store.set(STORAGE_KEY,JSON.stringify({name:'新名字'}));assert.equal(loadState(storage).name,'新名字');
});
test('hash routes support app tabs and nested contacts with unknown fallback',()=>{
  assert.deepEqual(parseRoute('#/chat/lin'),{name:'chat',id:'lin'});assert.deepEqual(parseRoute('#/agent'),{name:'agent'});assert.deepEqual(parseRoute('#/nope'),{name:'tank'});
});
