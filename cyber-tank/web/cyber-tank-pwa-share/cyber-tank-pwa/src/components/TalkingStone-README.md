# 会眨眼、会说话的小石头

将 `TalkingStone.jsx` 与 `TalkingStone.css` 放在同一目录，React 组件会自动导入 CSS。它不依赖图片、图标库或云端服务。

```jsx
import TalkingStone, { StoneFace } from './components/TalkingStone.jsx';

export default function Example() {
  return <TalkingStone />;
}
```

- 点击石头，或用 Tab 聚焦后按 Enter / Space，按顺序轮播三句话；× 收起气泡。
- `StoneFace` 只渲染石头与眼睛，适合用于顶部日记图标。
- `lines` 属性可以传入自定义台词数组，默认使用文件内的 `STONE_LINES`。
- `className` 属性用于控制布局。鱼缸页用绝对定位，共育页放在输入框上方的 flex 区域。
- CSS `stone-blink` 控制自动眨眼，支持系统减少动画偏好。`stone-eye` 中只有小号深色豆豆眼，没有眼白或白色高光。圆润石头、浅腮红和小微笑由 SVG 绘制。
- 这是前端预设台词组件，不发送数据或调用 AI。

共育水域另使用 `(用户清澈度 + 好友清澈度) / 2` 计算清澈度；遮罩不透明度为 `1 - 平均清澈度 / 100`。当前好友数据为本机演示值 80%，未来接入好友实时状态后直接替换该输入。
