import React, { useState } from 'react';
import './TalkingStone.css';

// The aquarium and shared world use the same lines and component.
export const STONE_LINES = [
  '你好，我是一个i石头',
  '鱼游过我的时候很舒服',
  '你们聊得好开心啊，感觉我脑袋痒痒的要长珊瑚了',
];

export function StoneFace({ className = '' }) {
  return <svg className={`stone-face ${className}`} viewBox="0 0 120 90" aria-hidden="true">
    <path className="stone-body" d="M15 63C15 47 23 27 39 22C47 14 65 13 77 20C94 22 105 41 106 59C109 72 95 79 78 80H41C23 80 12 75 15 63Z" fill="#9cafa7"/>
    <path d="M22 49C26 33 37 26 47 24C56 20 66 20 74 23C55 22 38 29 29 47Z" fill="#bdcbc1"/>
    <path d="M17 66C28 74 44 75 61 75C81 75 98 71 105 63C103 75 92 80 77 80H41C28 80 18 76 17 66Z" fill="#81988f"/>
    <path d="M30 39h4v3h-4zM87 42h3v3h-3z" fill="#8fa59b"/>
    <g className="stone-cheeks" fill="#c69b91" opacity=".68">
      <rect x="29" y="59" width="10" height="4" rx="2"/>
      <rect x="81" y="59" width="10" height="4" rx="2"/>
    </g>
    <g className="stone-eye stone-eye-left">
      <ellipse className="stone-pupil" cx="45" cy="53" rx="3.5" ry="5" fill="#2b403d"/>
    </g>
    <g className="stone-eye stone-eye-right">
      <ellipse className="stone-pupil" cx="75" cy="53" rx="3.5" ry="5" fill="#2b403d"/>
    </g>
    <path d="M56 61Q60 65 64 61" fill="none" stroke="#4f6860" strokeWidth="2" strokeLinecap="round"/>

  </svg>;
}

/** No external images or services needed. Click, Enter or Space cycles speech. */
export default function TalkingStone({ className = '', lines = STONE_LINES }) {
  const [index, setIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  function speak() {
    if (!lines.length) return;
    setIndex(i => (i + 1) % lines.length);
    setOpen(true);
  }
  return <div className={`talking-stone-widget ${className}`}>
    {open && <div className="stone-dialogue" role="status" aria-live="polite">
      <p>{lines[index]}</p>
      <button type="button" className="stone-dismiss" onClick={() => setOpen(false)} aria-label="收起小石头的话">×</button>
    </div>}
    <button type="button" className="stone-trigger" onClick={speak} aria-label="和小石头说话" aria-expanded={open}>
      <StoneFace/>
    </button>
  </div>;
}
