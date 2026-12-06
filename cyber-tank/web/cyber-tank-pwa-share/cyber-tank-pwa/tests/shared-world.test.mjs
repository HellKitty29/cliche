import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,normalizeState,sharedClarity,appendSharedMessage} from '../src/model.js';
test('shared clarity is the mean, including fractional percentages and bounds',()=>{
 assert.equal(sharedClarity(65,80),72.5);assert.equal(sharedClarity(70,80),75);
 assert.equal(sharedClarity(0,100),50);assert.equal(sharedClarity(-10,120),50);
 assert.equal(sharedClarity(NaN,80),72.5);
});
test('shared messages do not manufacture an observer or friend reply',()=>{
 const initial=initialState();const next=appendSharedMessage(initial,' 我也喜欢这首歌 ');
 assert.deepEqual(next.sharedChats,[{self:true,text:'我也喜欢这首歌'}]);
 assert.equal(appendSharedMessage(next,'  '),next);
 assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(next))).sharedChats,next.sharedChats);
});
test('legacy AI replies are retained separately and never impersonate the friend',()=>{
 const old={agentChats:[{self:true,text:'你好'},{self:false,text:'我是一块石头'}]};
 const next=normalizeState(old);assert.deepEqual(next.sharedChats,[{self:true,text:'你好'}]);
 assert.equal(next.agentChats.length,2);assert.equal(next.friendClarity,80);
 assert.deepEqual(normalizeState({...old,sharedChats:[]}).sharedChats,[]);
});
