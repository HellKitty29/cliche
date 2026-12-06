import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { initialState, loadState, parseRoute, people, STORAGE_KEY, recordNote, careForSelf, addCareAction, buyDecor, toggleDecor, DECOR, fishFriend, fishReply, NOTE_MOODS, sharedClarity, appendSharedMessage } from './model.js';
import TalkingStone, { StoneFace } from './components/TalkingStone.jsx';
import { usePWA } from './usePWA.js';
import ArduinoWater from './components/ArduinoWater.jsx';

const sprite = `${import.meta.env.BASE_URL}art.svg`;
function Icon({ name, className = '' }) { const pixel={grow:'pixels/grow.png',letters:'pixels/messages.png',profile:'pixels/me.png'}[name]; if(pixel)return <img className={`icon pixel-logo ${className}`} src={`${import.meta.env.BASE_URL}${pixel}`} alt=""/>; if(name==='fish') return <img className={`icon pixel-logo ${className}`} src={`${import.meta.env.BASE_URL}fish.png`} alt=""/>; return <svg className={`icon ${className}`} aria-hidden="true"><use href={`${sprite}#i-${name}`} /></svg>; }
function Art({ name }) { return <svg aria-hidden="true" viewBox={name === 'stone' ? '0 0 140 100' : name === 'plant' ? '0 0 150 180' : '0 0 120 70'}><use href={`${sprite}#${name}-art`} /></svg>; }
function Avatar({ name, color = 'blue', children, src }) { return <span className={`avatar ${color} ${src?'sprite-avatar':''}`}>{src?<img src={`${import.meta.env.BASE_URL}${src}`} alt=""/>:children || name?.slice(0, 1)}</span>; }
function Button({ children, secondary, ...props }) { return <button className={secondary ? 'button secondary' : 'button'} {...props}>{children}</button>; }
function Row({ icon, title, subtitle, onClick, checked }) { return <button type="button" className="setting-row" onClick={onClick} role={checked === undefined ? undefined : 'switch'} aria-checked={checked}><Icon name={icon} /><span className="row-text"><strong>{title}</strong>{subtitle && <small>{subtitle}</small>}</span>{checked === undefined ? <span className="chevron">›</span> : <span className={`switch ${checked ? 'on' : ''}`} aria-hidden="true" />}</button>; }
function Speech({ name, children, self, agent, avatar }) { return <div className={`message ${self ? 'self' : ''} ${agent ? 'agent-message' : ''}`}><Avatar name={name} src={avatar}>{agent && <Icon name="stone" />}</Avatar><div><small>{name}</small><p>{children}</p></div></div>; }

function Sheet({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; d.showModal(); return () => { if (d.open) d.close(); }; }, []);
  return <dialog ref={ref} className="sheet" aria-labelledby="sheet-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="sheet-body"><div className="sheet-handle" /><header><h2 id="sheet-title">{title}</h2><button className="icon-button" onClick={close} aria-label="关闭"><Icon name="close" /></button></header>{children}</div></dialog>;
}
function Composer({ send, placeholder = '慢慢说，不着急…' }) {
  const [draft, setDraft] = useState('');
  return <form className="composer" onSubmit={e => { e.preventDefault(); if (!draft.trim()) return; send(draft.trim()); setDraft(''); }}><input aria-label="消息内容" value={draft} onChange={e => setDraft(e.target.value)} maxLength={500} placeholder={placeholder} autoComplete="off" enterKeyHint="send" /><button className="send" disabled={!draft.trim()} aria-label="发送消息"><Icon name="send" /></button></form>;
}
function PixelIcon({name}) {
  return <svg className="pixel-icon" viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">{name==='poop'?<><path fill="#8b6753" d="M10 3h4v4h3v4h3v4h2v6H2v-6h3v-4h4V7h1z"/><path fill="#b68d6f" d="M10 7h4v3h-4zM6 13h10v3H6z"/></>:name==='feed'?<><path fill="#cb8150" d="M5 9h14v12H5z"/><path fill="#f1bd69" d="M8 11h8v3H8zM7 3h3v3H7zM15 1h3v3h-3zM17 6h3v3h-3z"/></>:name==='house'?<><path fill="#b67558" d="M2 9h4V5h4V2h4v3h4v4h4v4H2z"/><path fill="#e2d2ad" d="M5 13h14v9H5z"/><path fill="#6a8490" d="M10 16h4v6h-4z"/></>:name==='plant'?<path fill="#6d9783" d="M11 3h3v9h3V7h4v10h-7v5h-3v-6H4V7h4v6h3z"/>:<><path fill="#8b9c9d" d="M7 7h10v3h4v10H3v-7h4z"/><path fill="#b3c1ba" d="M7 10h9v3H7z"/></>}</svg>;
}
function Aquarium({data,visit,feedEffect=0,poopEffect=0,greeting,synchronized=false}) {
  const decor=visit?[]:data.placedDecor.filter(id=>id!=='stone');
  return <div className={`aquarium pixel-world ${synchronized?'arduino-water':''}`} role="region" aria-label={visit?'朋友的像素小鱼':`一条游动的小鱼，水清澈度 ${data.clarity}%，缸底 ${data.poop} 堆便便`}>
    {!synchronized&&<div className="ambient-light" style={{background: data.lightTemp<4500?'#edc48f':'#9bcada',opacity:Math.abs(data.lightTemp-4500)/15000}} />}
    <div className="tank-world">
      {synchronized?<ArduinoWater/>:<div key={`fish-${feedEffect}-${poopEffect}`} className={`pixel-swimmer ${feedEffect?'eating':''} ${poopEffect?'releasing':''}`} style={{'--swim-duration':`${24-(data.waterTemp-16)*.5}s`}}><img className="pixel-fish" src={`${import.meta.env.BASE_URL}fish.png`} alt=""/></div>}
      <TalkingStone className="tank-stone-widget"/>
      {decor.map(id=><span className={`placed-sticker sticker-${id}`} key={id}><PixelIcon name={id}/></span>)}

      {!visit && Array.from({length:Math.min(data.poop,60)},(_,i)=><span key={i} className={`poop-pile ${poopEffect && i===Math.min(data.poop,60)-1?'fresh-poop':''}`} style={{left:`${8+(i%12)*7}%`,bottom:`${20+Math.floor(i/12)*9}px`}}><PixelIcon name="poop"/></span>)}
      {!visit && feedEffect>0 && <div key={feedEffect} className="pixel-food">{Array.from({length:6},(_,i)=><span key={i} style={{'--i':i}}/>)}</div>}
      {!synchronized&&[0,1,2,3].map(i=><span key={i} className="water-bubble" style={{left:`${18+i*23}%`,animationDelay:`-${i*2}s`}}/>)}
      {greeting>0&&<span key={greeting} className="ripple"/>}
    </div>
    {!synchronized&&<div className="water-haze" style={{opacity:visit?0:1-data.clarity/100}}/>}
  </div>;
}
function NotePage({type,save,draft,setDraft}) {
  const positive=type==='feed';
  const [moreMood,setMoreMood]=useState(!!draft.mood&&!NOTE_MOODS.includes(draft.mood));
  return <form className="note-page" onSubmit={e=>{e.preventDefault();if(draft.mood.trim()&&draft.text.trim())save(draft);}}>
    <div className="note-symbol"><PixelIcon name={type}/></div>
    <h1>{positive?'把美好喂给小鱼':'把不愉快放下来'}</h1>
    <p>{positive?'一点感激，一口小小的鱼食。':'写下来，让小鱼替你排出去。'}</p>
    <label className="field">当下的心情<span className="select-wrap"><select value={moreMood?'__more':draft.mood} onChange={e=>{const more=e.target.value==='__more';setMoreMood(more);setDraft({...draft,mood:more?'':e.target.value});}} required><option value="" disabled>选择现在的心情</option>{NOTE_MOODS.map(m=><option value={m} key={m}>{m}</option>)}<option value="__more">更多</option></select></span></label>
    {moreMood&&<label className="field custom-mood">用自己的话描述<input autoComplete="off" value={draft.mood} onChange={e=>setDraft({...draft,mood:e.target.value})} placeholder="比如：期待、平静、有点疲惫…" maxLength={40} required/></label>}

    <label className="field">{positive?'今天想感激的事情':'今天不愉快的事情'}<textarea value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})} placeholder={positive?'也许是一顿热饭，或一句关心…':'这里装得下你的烦心事…'} maxLength={2000} required/></label>
    <small className="note-private">只保存在这台设备，不会分享给其他人。</small>
    <Button type="submit" disabled={!draft.mood.trim()||!draft.text.trim()}>{positive?'记下来，喂给小鱼':'记下来，排出去'}</Button>
  </form>;
}

export default function App() {
  const [data, setData] = useState(() => { try { return loadState(localStorage); } catch { return initialState(); } });
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [sheet, setSheet] = useState(null);
  const [toast, setToast] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [feedEffect, setFeedEffect] = useState(0);
  const [poopEffect, setPoopEffect] = useState(0);
  const [drafts,setDrafts] = useState({feed:{mood:'',text:''},poop:{mood:'',text:''}});
  const [greeting, setGreeting] = useState(0);
  const pwa = usePWA();
  const scroll = useRef(null), log = useRef(null), positions = useRef({}), previousRoute = useRef('');
  const allPeople = [...people, ...data.extra];
  const person = [...allPeople,fishFriend].find(p => p.id === route.id);
  const activeTab = ['chat', 'visit'].includes(route.name) ? 'messages' : route.name;
  const chatMode = route.name === 'agent' || route.name === 'chat';
  const routeKey = `${route.name}/${route.id || ''}`;
  const notify = text => setToast(text);
  const patch = fields => setData(d => ({ ...d, ...fields }));
  const go = (name, id) => { location.hash = `/${name}${id ? `/${id}` : ''}`; };
  const back = () => go(route.name==='note'?'tank':'messages');

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); setStorageError(false); } catch { setStorageError(true); } }, [data]);
  useEffect(() => { const changed = () => { if (scroll.current) positions.current[previousRoute.current] = scroll.current.scrollTop; setRoute(parseRoute(location.hash)); setSheet(null); }; addEventListener('hashchange', changed); return () => removeEventListener('hashchange', changed); }, []);
  useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = positions.current[routeKey] || 0; previousRoute.current = routeKey; }, [routeKey]);
  useEffect(() => { if(!feedEffect&&!poopEffect)return;const timer=setTimeout(()=>{setFeedEffect(0);setPoopEffect(0);},4200);return()=>clearTimeout(timer);},[feedEffect,poopEffect]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 3200); return () => clearTimeout(id); }, [toast]);
  useLayoutEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [routeKey, data.sharedChats.length, data.chats[route.id]?.length]);
  useEffect(() => {
    const vv = window.visualViewport;
    const resize = () => { document.documentElement.style.setProperty('--app-height', `${vv?.height || innerHeight}px`); document.documentElement.style.setProperty('--app-top', `${vv?.offsetTop || 0}px`); document.documentElement.classList.toggle('keyboard-open', !!vv && innerHeight - vv.height > 150); };
    resize(); vv?.addEventListener('resize', resize); vv?.addEventListener('scroll', resize); window.addEventListener('resize', resize);
    return () => { vv?.removeEventListener('resize', resize); vv?.removeEventListener('scroll', resize); window.removeEventListener('resize', resize); };
  }, []);
  function playSound() {
    if (!data.sound) return;
    try { const ctx = new (window.AudioContext || window.webkitAudioContext)(), oscillator = ctx.createOscillator(), gain = ctx.createGain(); oscillator.connect(gain); gain.connect(ctx.destination); gain.gain.setValueAtTime(.06, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .3); oscillator.frequency.setValueAtTime(780, ctx.currentTime); oscillator.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + .3); oscillator.start(); oscillator.stop(ctx.currentTime + .3); oscillator.onended = () => ctx.close(); } catch { /* sound is an optional enhancement */ }
  }
  function saveNote(draft) {
    const type=route.id;
    setData(d=>recordNote(d,{...draft,type}));
    setDrafts(d=>({...d,[type]:{mood:'',text:''}}));
    setFeedEffect(type==='feed'?Date.now():0); setPoopEffect(type==='poop'?Date.now():0);
    playSound(); go('tank'); notify(type==='feed'?'日记已保存，小鱼吃到鱼食了。':'日记已保存，不愉快已经放下了。');
  }
  function care(label) { setData(careForSelf); notify(data.clarity>=100?`${label}已记下，水已经很清澈了。`:`${label}已记下，清澈度 +5%`); }
  function sendShared(text) { setData(d=>appendSharedMessage(d,text)); }
  function sendPrivate(text) { const id = route.id; setData(d => ({ ...d, chats: { ...d.chats, [id]: [...(d.chats[id] || []), { self: true, text }, ...(id==='fish'?[{self:false,text:fishReply(text)}]:[])].slice(-200) } })); }

  async function install() { if (pwa.canInstall) { try { const yes = await pwa.install(); if (yes) notify('安装已确认，可从主屏幕打开。'); } catch { setSheet('install'); } } else setSheet('install'); }

  function tankPage() { return <>
    <Aquarium synchronized data={data} feedEffect={feedEffect} poopEffect={poopEffect} onStone={()=>go('agent')}/>
    <div className="tank-tools">{[['feed','喂食'],['poop','拉屎'],['decor','布置'],['travel',data.travel?'旅途中':'旅行']].map(([id,label])=><button key={id} onClick={()=>['feed','poop'].includes(id)?go('note',id):setSheet(id)}>{['feed','poop'].includes(id)?<PixelIcon name={id}/>:id==='decor'?<PixelIcon name="house"/>:<Icon name="trip"/>}{label}</button>)}</div>
    <section className="care-panel"><div className="section-head"><h2>照顾自己</h2><button className="more-button" onClick={()=>setSheet('care')}>More...</button></div><div className="care-buttons">{['运动','喝水','冥想'].map((label,i)=><button key={label} onClick={()=>care(label)}><span aria-hidden="true">{['✦','◈','☼'][i]}</span>{label}</button>)}</div></section>
    <section className="diary-section"><div className="section-head"><h2>日记</h2></div>{data.diary.length===0?<p className="diary-empty">喂食或拉屎后，你的日记会留在这里。</p>:[...data.diary].reverse().map(n=><article className="diary-entry" key={n.id}><div><time dateTime={n.date}>{new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric'}).format(new Date(n.date))}</time><h3>{n.mood}</h3><p>{n.text}</p></div><span className={`diary-mark ${n.type}`} role="img" aria-label={n.type==='feed'?'喂食':'拉屎'}><PixelIcon name={n.type}/></span></article>)}</section>
  </>; }

  function agentPage() {
    const clarity=sharedClarity(data.clarity,data.friendClarity);
    return <div className="shared-world chat-layout" role="region" aria-label={`共育鱼缸，清澈度 ${clarity}%`} style={{'--shared-haze':1-clarity/100}}>
      <div className="shared-water-haze" aria-hidden="true"/>
      <button className="stone-diary-banner" onClick={()=>setSheet('stone-diary')} aria-label="打开石头日记"><span className="diary-stone"><StoneFace/></span><span>石头日记</span><Icon name="letters"/></button>
      <div className="chat-log shared-log" ref={log}>
        <Speech name="小林" avatar="pixels/saury.jpg">你也喜欢听 country road 吗？</Speech>
        <Speech name={data.name} avatar="fish.png" self>喜欢！好老的歌哦，听着就想出去走走。</Speech>
        {data.sharedChats.map((m,i)=><Speech key={i} name={m.self?data.name:'小林'} avatar={m.self?'fish.png':'pixels/saury.jpg'} self={m.self}>{m.text}</Speech>)}
      </div>
      <div className="shared-stone-dock"><TalkingStone/></div>
      <Composer send={sendShared} placeholder="和小林说说今天…"/>
    </div>;
  }

  function messagesPage() { return <div className="messages-page">
    {data.recommend&&<button className="encounter-row" onClick={()=>go('visit','lin')}><Avatar name="小林" src={people[0].avatar}/><span className="contact-copy"><span className="encounter-label">今日相遇</span><strong>小林</strong><span>看看 TA 的鱼缸和你们的相同之处</span></span><span className="encounter-city">杭州</span></button>}
    <div className="section-head contacts-heading"><h2>我的联系</h2><span>{allPeople.length} 位朋友 · 1 条小鱼</span></div>
    <div className="contacts">{[fishFriend,...allPeople].map(p=><button className="contact" key={p.id} onClick={()=>go('chat',p.id)}><Avatar name={p.name} src={p.avatar} color={p.color}/><span className="contact-copy"><strong>{p.name}</strong><span>{data.chats[p.id]?.at(-1)?.text||p.message}</span></span><small>{data.chats[p.id]?.length?'刚刚':p.time}</small></button>)}</div>
  </div>; }

  function privateChat() { if (!person) return <div className="empty-state"><h2>这位朋友暂时不在这里</h2><Button onClick={back}>返回消息</Button></div>; return <div className="chat-layout"><div className="chat-note">{person.id==='fish'?'小鱼使用预设回复 · 对话只保存在本机':'演示聊天 · 内容保存在本机，不会发给他人'}</div><div className="chat-log" ref={log}><div className="date-separator">你们的故事，从这里开始</div><Speech name={person.name} avatar={person.avatar}>{person.message}</Speech>{(data.chats[person.id]||[]).map((m,i)=><Speech key={i} name={m.self?data.name:person.name} self={m.self} avatar={m.self?undefined:person.avatar}>{m.text}</Speech>)}</div><div className="quick-prompts">{person.id==='fish'?<><button onClick={()=>sendPrivate('今天有点累')}>今天有点累</button><button onClick={()=>go('tank')}>回到鱼缸</button></>:person.id==='lin' ? <button onClick={()=>go('agent')}><Icon name="stone"/>{data.agentName} · 进入共同空间</button> : <button onClick={()=>{sendPrivate('邀请你共同培育一位观察者。（本地演示，尚未发送）');notify('已记录演示邀请，未向外发送。');}}>邀请共同培育</button>}</div><Composer key={person.id} send={sendPrivate}/></div>; }

  function visitPage() { if (!person) return <div className="empty-state"><h2>这片水域暂时找不到了</h2><Button onClick={back}>返回消息</Button></div>; return <><div className="visit-profile"><Avatar name={person.name} src={person.avatar} color={person.color}/><div><h1>{person.name} 的水域</h1><p>{person.city} · {person.bio}</p></div></div><Aquarium data={data} visit greeting={greeting} onStone={()=>notify('这颗石头，收藏着主人与朋友的共同片段。')}/><section className="common-ground"><div className="section-head"><h2>你们的相同之处</h2><span>演示资料</span></div><ul>{(person.common||['愿意慢慢认识新朋友']).map(item=><li key={item}>{item}</li>)}</ul></section><div className="visit-actions"><Button onClick={()=>{setGreeting(v=>v+1);setData(d=>({...d,greetings:{...d.greetings,[person.id]:(d.greetings[person.id]||0)+1}}));notify('一圈涟漪留在了演示水域。');}}><Icon name="wave"/>留一圈涟漪</Button><Button secondary onClick={()=>go('chat',person.id)}><Icon name="chat"/>聊一聊</Button></div><p className="page-end">轻轻打招呼，或只是安静看看。<br/>对方的水域由主人布置。</p></>; }

  function mePage() { return <><div className="page-intro"><span className="eyebrow">YOUR OWN PACE</span><h1>我的</h1><p>世界很大，按自己的节奏来。</p></div><section className="profile"><Avatar name={data.name}/><div><h2>{data.name}</h2><p>{data.bio}</p></div><button onClick={()=>setSheet('profile')}>编辑</button></section>{!pwa.installed && <button className="install-card" onClick={install}><span className="install-icon"><Icon name="fish"/></span><span><strong>把小鱼放在主屏幕</strong><small>点一下图标，就回到这片水域</small></span><Icon name="plus"/></button>}<h2 className="group-label">我的小世界</h2><section className="settings"><Row icon="device" title="我的设备" subtitle="演示模式 · 未连接实体鱼缸" onClick={()=>setSheet('device')}/><Row icon="heart" title="接收相遇推荐" subtitle="在消息页遇见有意思的人" checked={data.recommend} onClick={()=>patch({recommend:!data.recommend})}/><Row icon="fish" title="开放鱼缸来访" subtitle="保存接待偏好，联网服务尚未接入" checked={data.visitors} onClick={()=>patch({visitors:!data.visitors})}/><Row icon="bell" title="轻柔交互音" subtitle="喂食时，听见一声轻轻的水滴" checked={data.sound} onClick={()=>patch({sound:!data.sound})}/></section><h2 className="group-label">关于与偏好</h2><section className="settings"><Row icon="stone" title="观察者偏好" subtitle={data.quiet?'安静陪伴':'偶尔主动 · 当前为预设演示'} onClick={()=>setSheet('cultivate')}/><Row icon="device" title={pwa.installed?'已添加到主屏幕':'安装与离线'} subtitle={pwa.offlineReady?'离线缓存已就绪':pwa.error||'首次联网后准备离线缓存'} onClick={()=>setSheet('install')}/><Row icon="shield" title="本机数据与隐私" onClick={()=>setSheet('privacy')}/><Row icon="wave" title="关于 Cyber Tank" subtitle="React + Vite · PWA 0.5" onClick={()=>setSheet('about')}/><Row icon="leaf" title="原型使用说明" onClick={()=>setSheet('terms')}/></section><p className="page-end">Two strangers. One little world.</p></>; }

  function sheetContent() {
    const close=()=>setSheet(null);
    switch(sheet) {
      case 'stone-diary': return <Sheet title="石头日记" close={close}><div className="stone-journal-entry"><time dateTime="2026-12-06">12.6</time><p>我们两个都喜欢听country road，好老的歌哦</p></div><details className="shared-info"><summary>关于这片水域</summary><p>清澈度 =（你 {data.clarity}% + 小林 {data.friendClarity}%）÷ 2 = {sharedClarity(data.clarity,data.friendClarity)}%。小林的数值和初始对话为演示；新消息只保存在本机。</p></details></Sheet>;

      case 'care': return <Sheet title="照顾自己的小事" close={close}><div className="care-extra">{['早睡','早起',...data.customCare].map(label=><button key={label} onClick={()=>care(label)}>{label}</button>)}</div><form onSubmit={e=>{e.preventDefault();const name=new FormData(e.currentTarget).get('action').trim();const next=addCareAction(data,name);if(next===data){notify('这个按钮已存在，或已达到 12 个自定义按钮。');return;}setData(next);e.currentTarget.reset();}}><label className="field">添加自己的小习惯<input name="action" placeholder="例如：晒太阳" maxLength={12} required/></label><Button type="submit" secondary>添加按钮</Button></form><p className="sheet-copy">每完成一件小事，水的清澈度增加 5%。<br/>当前清澈度：{data.clarity}%</p></Sheet>;
      case 'decor': return <Sheet title="布置" close={close}>
        <label className="slider-label" htmlFor="water-temp">水温 <span>{data.waterTemp}°C</span></label><input id="water-temp" className="range" type="range" min="16" max="32" value={data.waterTemp} onChange={e=>patch({waterTemp:Number(e.target.value)})}/>
        <label className="slider-label" htmlFor="light-temp">光温 <span>{data.lightTemp} K</span></label><input id="light-temp" className="range" type="range" min="2700" max="7500" step="100" value={data.lightTemp} onChange={e=>patch({lightTemp:Number(e.target.value)})}/>
        <div className="section-head"><h2>置景小铺</h2><span>{data.shells} 演示贝壳</span></div><p className="shop-caption">小石头常驻鱼缸。其他置景可演示购买，不会扣款。</p>
        <div className="decor-shop">{DECOR.filter(item=>item.id!=='stone').map(item=>{const owned=data.ownedDecor.includes(item.id),placed=data.placedDecor.includes(item.id);return <div className="shop-item" key={item.id}><PixelIcon name={item.id}/><strong>{item.name}</strong><small>{owned?'已拥有':`${item.price} 贝壳`}</small><button disabled={!owned&&data.shells<item.price} aria-pressed={owned?placed:undefined} onClick={()=>{setData(d=>owned?toggleDecor(d,item.id):buyDecor(d,item.id));notify(owned?(placed?'已收起置景。':'已放入鱼缸。'):'演示购买成功，已放入鱼缸。');}}>{owned?(placed?'收起':'放入'):data.shells<item.price?'贝壳不足':'演示购买'}</button></div>;})}</div><Button onClick={close}>完成</Button></Sheet>;
      case 'travel': return <Sheet title={data.travel?'泡泡的旅行':'替你看看世界'} close={close}><div className="travel-art"><Icon name="trip"/></div><h3 className="center">上海 · 杭州</h3><p className="sheet-copy center">{data.travel?'正在前往有雨声的水域。':'不用想好开场白，让泡泡带着好奇出发。'}<br/>这是一段虚拟旅程，随时可以回来。</p><div className="notice">当前展示出发与召回，尚未连接真实的陌生人。</div><Button onClick={()=>{patch({travel:!data.travel});close();notify(data.travel?'泡泡回到了熟悉的水域。':'泡泡出发了，随时可以叫它回家。');}}>{data.travel?'叫泡泡回家':'出发吧'}</Button></Sheet>;
      case 'cultivate': return <Sheet title="慢慢培育它" close={close}><form onSubmit={e=>{e.preventDefault();const name=new FormData(e.currentTarget).get('name').trim();if(!name)return;patch({agentName:name});close();notify('它记住了这个名字。');}}><div className="sheet-stone"><Art name="stone"/></div><label className="field">给观察者一个名字<input name="name" defaultValue={data.agentName} maxLength={12} required/></label><Row icon="moon" title="安静陪伴" subtitle="保存偏好 · 原型只在你发言后回复" checked={data.quiet} onClick={e=>{e?.preventDefault();patch({quiet:!data.quiet});}}/><button className="button full" type="submit">保存</button></form></Sheet>;
      case 'memories': return <Sheet title="共同的记忆" close={close}><p className="sheet-copy">只收藏你们主动选择留下的片段。</p><div className="memory"><small>最初的相遇 · 示例</small><p>“原来你也喜欢下雨天。”</p></div>{data.memories.map((m,i)=><div className="memory" key={i}><p>{m}</p><button onClick={()=>{setData(d=>({...d,memories:d.memories.filter((_,n)=>n!==i)}));notify('已移除这段本地记忆。');}}>移除</button></div>)}<form onSubmit={e=>{e.preventDefault();let text=new FormData(e.currentTarget).get('memory').trim();if(!text)return;setData(d=>({...d,memories:[...d.memories,text].slice(-100)}));e.currentTarget.reset();notify('一个小小的瞬间，被留下了。');}}><label className="field">想留下什么？<textarea name="memory" placeholder="我们各自窗外，都有一棵树。" maxLength={300} required/></label><button className="button full">放进记忆盒子</button></form></Sheet>;
      case 'add': return <Sheet title="让熟悉的人来坐坐" close={close}><p className="sheet-copy">先添加一位本地演示联系人，体验聊天与拜访。不会发送真实邀请。</p><form onSubmit={e=>{e.preventDefault();let name=new FormData(e.currentTarget).get('name').trim();if(!name)return;let id='p'+Date.now();setData(d=>({...d,extra:[...d.extra,{id,name,initial:name.slice(0,1),city:'远方',bio:'一位愿意慢慢认识的朋友。',message:'你们的故事，从这里开始。',time:'刚刚',color:'blue'}]}));close();go('chat',id);}}><label className="field">朋友的昵称<input name="name" maxLength={20} placeholder="怎么称呼 TA？" required/></label><button className="button full">添加演示联系人</button></form></Sheet>;
      case 'profile': return <Sheet title="关于你的一小部分" close={close}><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget), name=f.get('name').trim();if(!name)return;patch({name,bio:f.get('bio').trim()});close();}}><label className="field">昵称<input name="name" defaultValue={data.name} maxLength={20} required/></label><label className="field">一句话介绍<textarea name="bio" defaultValue={data.bio} maxLength={80}/></label><button className="button full">保存</button></form></Sheet>;
      case 'device': return <Sheet title="我的鱼缸设备" close={close}><div className="travel-art"><Icon name="device"/></div><p className="sheet-copy">当前操作作用于网页中的演示鱼缸。实体设备绑定、实时同步和传感器数据将在接入硬件后开放。</p><div className="notice">Cyber Tank · 未连接</div><Button onClick={close}>继续体验</Button></Sheet>;
      case 'install': return <Sheet title={pwa.installed?'小鱼已在你的主屏幕':'把小鱼放在主屏幕'} close={close}><img className="install-preview" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} width="76" height="76" alt="52HZ App 图标"/>{pwa.installed?<p className="sheet-copy">你正在独立的 App 窗口中。下次点主屏幕上的小鱼，就能回到这里。</p>:<><p className="sheet-copy">添加后，从图标启动，体验独立窗口。</p><div className="instruction"><h3>iPhone / iPad</h3><p>在 Safari 打开网页，点击分享按钮，选择「添加到主屏幕」。若出现「作为网页 App 打开」，请保持开启。</p><h3>Android</h3><p>在 Chrome 或支持 PWA 的浏览器中打开，选择菜单里的「安装应用」或「添加到主屏幕」。微信等内置浏览器请先选择在系统浏览器打开。</p></div>{pwa.canInstall&&<Button onClick={install}>安装到主屏幕</Button>}</>}<div className="notice">{pwa.offlineReady?'离线缓存已就绪：鱼缸、本机聊天和记忆可以离线使用。':pwa.error||'首次联网加载后准备缓存。需要 HTTPS 地址；开发时 localhost 也可使用。'}</div>{pwa.update?<Button onClick={pwa.applyUpdate}>更新并重新打开</Button>:<Button secondary onClick={async()=>{try{await pwa.checkUpdate();notify('已检查更新。可用版本会显示在顶部。');}catch{notify('暂时无法检查更新，联网后再试。');}}}>检查更新</Button>}</Sheet>;
      case 'privacy': return <Sheet title="你的内容，留在这里" close={close}><p className="sheet-copy">昵称、日记、清澈度、演示对话、置景和共同记忆，只保存在当前浏览器的本机存储中。没有跨设备同步，也没有上传给 AI。</p><div className="memory"><h3>观察者的边界</h3><p>正式产品中，它只参与双方选择的共同空间。当前使用预设回复，不读取其他私聊。</p></div><Button secondary onClick={()=>setSheet('reset')}>清除本机演示数据</Button></Sheet>;
      case 'reset': return <Sheet title="重新开始这片水域？" close={close}><p className="sheet-copy">将清除当前浏览器保存的日记、聊天、记忆、置景、联系人和偏好。安装与离线缓存会保留。</p><Button onClick={()=>{try{localStorage.removeItem('cybertank-v1');}catch{}setData(initialState());close();go('tank');notify('水域已恢复初始模样。');}}>确认清除</Button><Button secondary onClick={close}>保留现在的小世界</Button></Sheet>;
      case 'about': return <Sheet title="52HZ · Cyber Tank" close={close}><blockquote className="about-quote">Two strangers.<br/>One little world.</blockquote><p className="sheet-copy">通过养育小鱼、分享日常和共同培育一位观察者，按自己的节奏与他人建立联系。</p><div className="notice">React + Vite · Mobile-first PWA 0.5<br/>尚未接入真实 AI、社交网络与实体硬件。</div><Button secondary onClick={()=>setSheet('install')}>安装与离线</Button></Sheet>;
      case 'terms': return <Sheet title="原型使用说明" close={close}><p className="sheet-copy">这是用于讨论产品与交互的演示应用。初始人物和对话均为虚构，消息不会发送给他人，观察者回复不代表真实 AI 判断。</p><p className="sheet-copy">正式服务的用户协议与隐私政策尚未制定。此页面仅说明当前原型行为，无需填写真实个人信息即可体验。</p></Sheet>;
      default:return null;
    }
  }
  return <><aside className="desktop-note"><div className="desktop-mark"><Icon name="fish"/></div><span className="eyebrow">CYBER TANK / 0.5</span><h2>52HZ</h2><small>Two strangers. One little world.</small></aside><div className={`app-shell ${chatMode?'chat-mode':''} ${route.name==='agent'?'shared-mode':''}`}>{route.name!=='agent'&&<header className="app-header">{route.name==='note'?<><button className="icon-button" onClick={back} aria-label="返回鱼缸"><Icon name="back"/></button><div className="header-title">{route.id==='feed'?'喂食':'拉屎'} · 日记</div><span className="header-spacer"/></>:['chat','visit'].includes(route.name)?<><button className="icon-button" onClick={back} aria-label="返回消息"><Icon name="back"/></button><div className="header-title">{route.name==='chat'?person?.name||'聊天':'朋友的鱼缸'}</div><button className="header-action" onClick={()=>route.name==='chat'?(route.id==='fish'?go('tank'):go('visit',route.id)):go('chat',route.id)}>{route.name==='chat'?(route.id==='fish'?'回鱼缸':'看鱼缸'):'聊一聊'}</button></>:<><div className="wordmark"><Icon name="fish"/>52HZ</div><span className="demo-tag">{route.name==='tank'?'':pwa.online?'演示水域':'离线模式'}</span><button className="icon-button" aria-label={route.name==='messages'?'添加朋友':'设备与安装'} onClick={()=>setSheet(route.name==='messages'?'add':'install')}><Icon name={route.name==='messages'?'plus':'device'}/></button></>}</header>}{pwa.update&&<div className="update-banner"><span>小鱼有一个新版本</span><button onClick={pwa.applyUpdate}>更新</button></div>}{storageError&&<div className="warning" role="status">本机存储不可用，当前修改可能无法保留。</div>}<main ref={scroll} className={`page-content ${chatMode?'no-scroll':''} ${route.name==='tank'?'tank-page':''}`} key={routeKey}>{route.name==='note'?<NotePage key={route.id} type={route.id} save={saveNote} draft={drafts[route.id]} setDraft={draft=>setDrafts(d=>({...d,[route.id]:draft}))}/>:route.name==='tank'?tankPage():route.name==='agent'?agentPage():route.name==='messages'?messagesPage():route.name==='me'?mePage():route.name==='chat'?privateChat():visitPage()}</main>{!['chat','visit','note'].includes(route.name)&&<nav className="tab-bar" aria-label="主导航">{[['tank','fish','鱼缸'],['agent','grow','共育'],['messages','letters','消息'],['me','profile','我的']].map(([id,i,label])=><button key={id} className={activeTab===id?'active':''} aria-current={activeTab===id?'page':undefined} onClick={()=>go(id)}><span><Icon name={i}/></span>{label}</button>)}</nav>}</div>{sheet&&sheetContent()}<div className="toast-region" role="status" aria-live="polite">{toast&&<div className="toast">{toast}</div>}</div></>;
}
