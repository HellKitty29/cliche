export const STORAGE_KEY = 'cyber-tank-pwa-v2';
export const initialState = () => ({ name: 'Joanne', bio: '慢慢游，也会到想去的地方。', mood: '平静', theme: 'day', brightness: 85, decor: 'plants', travel: false, feed: 0, poop: 0, clarity: 65, friendClarity: 80, sharedChats: [], waterTemp: 24, lightTemp: 4500, diary: [], customCare: [], shells: 100, ownedDecor: [], placedDecor: [], agentName: '小石头', quiet: true, recommend: true, visitors: true, sound: false, memories: [], extra: [], chats: {}, agentChats: [], greetings: {} });
export const people = [
  { id: 'lin', name: '小林', initial: '林', city: '杭州', bio: '喜欢雨天和不赶时间的散步。', avatar:'pixels/lin.png', common:['喜欢慢慢散步','喜欢安静地养小鱼'], message: '今天晚上出来吃烧烤吗', time: '14:26', color: 'sage' },
  { id: 'yu', name: '阿屿', initial: '屿', city: '武汉', bio: '沿着江走，总会发现新的风景。', avatar:'pixels/yu.png', common:['喜欢沿江散步','在意鱼缸里的小变化'], message: '我看见你的鱼缸里有鱼粑粑，记得换水', time: '昨天', color: 'sand' },
  { id: 'mori', common:['喜欢城市里的安静角落','喜欢看展'], name: 'Mori', initial: 'M', city: '上海', bio: '想在城市里，找一小片安静的水域。', message: '周末要不要一起去看展？', time: '周五', color: 'lilac' },
];
export const fishFriend = {id:'fish',name:'小鱼',initial:'鱼',avatar:'fish.png',message:'咕噜，今天有什么想告诉我的？',time:'陪着你',color:'blue'};
export const NOTE_MOODS=['开心','不开心','迷茫','犹豫','幸福'];
export function sharedClarity(self, friend) {
  const clamp = n => Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 65;
  return (clamp(self) + clamp(friend)) / 2;
}
export function appendSharedMessage(data, text) {
  const clean=text.trim().slice(0,500);
  return clean ? {...data, sharedChats:[...data.sharedChats,{self:true,text:clean}].slice(-200)} : data;
}
export function fishReply(text) {
 if(/不开心|难过|累|烦/.test(text))return '咕噜，我在这里。今天可以先休息一会儿。';
 if(/开心|幸福|谢谢|喜欢/.test(text))return '咕噜咕噜！我也跟着你开心起来了。';
 if(/旅行|出门/.test(text))return '想去看看外面的水域，也想听听你路上的故事。';
 return '我听见啦。你慢慢说，我在水里陪着你。';
}
const bounded = (v, n, fallback = '') => typeof v === 'string' ? v.slice(0, n) : fallback;
export function normalizeState(value) {
  const base = initialState();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const data = { ...base };
  for (const [key, max] of [['name', 20], ['bio', 80], ['agentName', 12]]) data[key] = bounded(value[key], max, base[key]) || base[key];
  for (const key of ['travel', 'quiet', 'recommend', 'visitors', 'sound']) if (typeof value[key] === 'boolean') data[key] = value[key];
  for (const [key, allowed] of [['mood', ['平静', '开心', '有点累', '想独处']], ['theme', ['day', 'sunset', 'night']], ['decor', ['plants', 'shell', 'minimal']]]) if (allowed.includes(value[key])) data[key] = value[key];
  if (Number.isFinite(value.brightness)) data.brightness = Math.max(20, Math.min(100, value.brightness));
  if (Number.isFinite(value.feed)) data.feed = Math.max(0, Math.floor(value.feed));
  data.memories = Array.isArray(value.memories) ? value.memories.filter(m => typeof m === 'string').map(m => m.slice(0, 300)).slice(-100) : [];
  data.extra = Array.isArray(value.extra) ? value.extra.filter(p => typeof p?.id === 'string' && /^p[\w-]+$/.test(p.id) && typeof p.name === 'string').slice(0, 50).map(p => ({ id: p.id, name: p.name.slice(0,20), initial: p.name.slice(0,1), city: '远方', bio: '一位愿意慢慢认识的朋友。', message: '你们的故事，从这里开始。', time: '刚刚', color: 'blue' })) : [];
  const messages = rows => Array.isArray(rows) ? rows.filter(m => typeof m?.text === 'string').slice(-200).map(m => ({ text: m.text.slice(0,500), self: !!m.self })) : [];
  data.agentChats = messages(value.agentChats);
  // Keep legacy observer history separately; never relabel AI replies as a friend.
  data.sharedChats = Array.isArray(value.sharedChats) ? messages(value.sharedChats) : data.agentChats.filter(m=>m.self);
  for (const p of [...people, fishFriend, ...data.extra]) {
    if (value.chats?.[p.id]) data.chats[p.id] = messages(value.chats[p.id]);
    if (Number.isFinite(value.greetings?.[p.id])) data.greetings[p.id] = value.greetings[p.id];
  }
  for (const [key, min, max] of [['poop',0,100000],['clarity',0,100],['friendClarity',0,100],['waterTemp',16,32],['lightTemp',2700,7500],['shells',0,100000]]) {
    if (Number.isFinite(value[key])) data[key] = Math.max(min, Math.min(max, Math.round(value[key])));
  }
  data.diary = Array.isArray(value.diary) ? value.diary.filter(n => n && ['feed','poop'].includes(n.type) && typeof n.text === 'string' && Number.isFinite(Date.parse(n.date))).slice(-1000).map(n => ({id: bounded(n.id,80), type:n.type, mood:bounded(n.mood,40), text:n.text.slice(0,2000), date:n.date})) : [];
  data.customCare = Array.isArray(value.customCare) ? [...new Set(value.customCare.filter(n => typeof n === 'string').map(n=>n.trim().slice(0,12)).filter(n=>n && !CARE_ACTIONS.includes(n)))].slice(0,12) : [];
  data.ownedDecor = Array.isArray(value.ownedDecor) ? [...new Set(value.ownedDecor.filter(id=>DECOR.some(d=>d.id===id)))] : [];
  data.placedDecor = Array.isArray(value.placedDecor) ? [...new Set(value.placedDecor.filter(id=>data.ownedDecor.includes(id)))] : [];
  return data;
}
export function loadState(storage) {
  try {
    const current = storage.getItem(STORAGE_KEY);
    if (current) return normalizeState(JSON.parse(current));
    return normalizeState(JSON.parse(storage.getItem('cybertank-v1') || 'null'));
  } catch { return initialState(); }
}
export function agentReply(text) {
  if (/安静|累|休息/.test(text)) return '好，我安静地待在水草旁边。等你想说话的时候，我就在这里。';
  if (/话题|聊|做什么/.test(text)) return '如果可以把今天的一种声音送给对方，你会选什么？可以各自听一分钟，再慢慢说。';
  if (/记住|记忆/.test(text)) return '想留下哪一个瞬间？把你们愿意收藏的片段，放进「共同记忆」里吧。';
  if (/雨|树|颜色/.test(text)) return '这一点日常，像一圈小小的涟漪。愿意问问小林，此刻窗外是什么颜色吗？';
  return '我在听。想把它分享给小林，还是先让这件小事安静地留在这里？';
}
export function parseRoute(hash) {
  const [name, id] = hash.replace(/^#\/?/, '').split('/');
  if (name === 'note' && ['feed','poop'].includes(id)) return { name, id };
  if (['chat', 'visit'].includes(name) && id) return { name, id };
  return { name: ['tank', 'agent', 'messages', 'me'].includes(name) ? name : 'tank' };
}

export const CARE_ACTIONS = ['运动','喝水','冥想','早睡','早起'];
export const DECOR = [{id:'stone',name:'小石头',price:20},{id:'house',name:'小房屋',price:40},{id:'plant',name:'水草',price:15}];
export function recordNote(data, {type,mood,text,date=new Date().toISOString(),id=globalThis.crypto?.randomUUID?.() || `note-${Date.now()}-${Math.random().toString(36).slice(2)}`}) {
  if (!['feed','poop'].includes(type) || !mood?.trim() || !text?.trim() || !Number.isFinite(Date.parse(date))) return data;
  const note={id,type,mood:mood.trim().slice(0,40),text:text.trim().slice(0,2000),date};
  return {...data, [type]:data[type]+1, diary:[...data.diary,note].slice(-1000)};
}
export function careForSelf(data) { return {...data, clarity:Math.min(100,data.clarity+5)}; }
export function addCareAction(data, name) {
  const label=name.trim().slice(0,12);
  if (!label || CARE_ACTIONS.includes(label) || data.customCare.includes(label) || data.customCare.length>=12) return data;
  return {...data,customCare:[...data.customCare,label]};
}
export function buyDecor(data, id) {
  const item=DECOR.find(d=>d.id===id);
  if (!item || data.ownedDecor.includes(id) || data.shells<item.price) return data;
  return {...data,shells:data.shells-item.price,ownedDecor:[...data.ownedDecor,id],placedDecor:[...data.placedDecor,id]};
}
export function toggleDecor(data,id) {
  if (!data.ownedDecor.includes(id)) return data;
  return {...data,placedDecor:data.placedDecor.includes(id)?data.placedDecor.filter(i=>i!==id):[...data.placedDecor,id]};
}
