import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordNote,careForSelf,addCareAction,buyDecor,toggleDecor,normalizeState,parseRoute} from '../src/model.js';
const note={id:'test-note',type:'feed',mood:'安心',text:'谢谢今天的热饭',date:'2026-12-06T08:00:00.000Z'};
test('saving notes has matching fish effects and survives storage reload',()=>{
  let data=recordNote(initialState(),note);
  assert.equal(data.feed,1);assert.equal(data.poop,0);assert.equal(data.diary[0].date,note.date);
  data=recordNote(data,{...note,id:'second',type:'poop',text:'赶路很累'});
  assert.equal(data.feed,1);assert.equal(data.poop,1);assert.equal(data.diary.length,2);
  const restored=normalizeState(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(restored.diary,data.diary);assert.equal(restored.poop,1);
});
test('empty, invalid, or cancelled notes have no effects',()=>{
  const data=initialState();
  for (const bad of [{text:'  '},{mood:' '},{type:'invalid'},{date:'not a date'}]) assert.equal(recordNote(data,{...note,...bad}),data);
});
test('self care changes overlay opacity by .05 until fully clear',()=>{
  let data=initialState();assert.equal(careForSelf(data).clarity-data.clarity,5);
  for(let i=0;i<30;i++)data=careForSelf(data);
  assert.equal(data.clarity,100);assert.equal(careForSelf({...data,clarity:98}).clarity,100);
});
test('custom care labels are trimmed, unique, and cannot duplicate built-in labels',()=>{
  const data=addCareAction(initialState(),' 晒太阳 ');assert.deepEqual(data.customCare,['晒太阳']);
  assert.equal(addCareAction(data,'晒太阳'),data);assert.equal(addCareAction(data,'运动'),data);
  assert.equal(addCareAction(data,' '),data);
});
test('demo purchase charges once, persists ownership, and can be put away',()=>{
  const data=buyDecor(initialState(),'house');assert.equal(data.shells,60);assert.deepEqual(data.placedDecor,['house']);
  assert.equal(buyDecor(data,'house'),data);assert.equal(buyDecor(data,'not-an-item'),data);
  const poor={...initialState(),shells:0};assert.equal(buyDecor(poor,'house'),poor);
  const hidden=toggleDecor(data,'house');assert.deepEqual(hidden.placedDecor,[]);assert.deepEqual(toggleDecor(hidden,'house').placedDecor,['house']);
  assert.equal(toggleDecor(initialState(),'house').placedDecor.length,0);assert.deepEqual(normalizeState(data).ownedDecor,['house']);
});
test('old state gains defaults and corrupt journal/decor data is rejected',()=>{
  assert.equal(normalizeState({name:'Joanne'}).clarity,65);
  const data=normalizeState({diary:[null,{type:'feed',text:'x',date:'invalid'}],clarity:999,poop:-1,placedDecor:['house'],customCare:['运动','a','a',null]});
  assert.deepEqual(data.diary,[]);assert.equal(data.clarity,100);assert.equal(data.poop,0);assert.deepEqual(data.placedDecor,[]);assert.deepEqual(data.customCare,['a']);
});
test('journal has dedicated routes with unknown type falling back safely',()=>{
  assert.deepEqual(parseRoute('#/note/feed'),{name:'note',id:'feed'});
  assert.deepEqual(parseRoute('#/note/poop'),{name:'note',id:'poop'});
  assert.deepEqual(parseRoute('#/note/nope'),{name:'tank'});
});
test('fish conversation survives reload without leaking into other contacts',()=>{
  const state=initialState();state.chats.fish=[{self:true,text:'你好小鱼'},{self:false,text:'咕噜'}];
  const restored=normalizeState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored.chats.fish,state.chats.fish);assert.equal(restored.chats.lin,undefined);
});
