# 52HZ · Cyber Tank PWA

Mobile-first React + Vite 应用。四个页面：鱼缸、共育、消息、我的。包含手机底部导航、页面内滚动、聊天键盘适配、原生 dialog 底部面板、主屏幕安装引导、离线缓存与更新提示。

## 本地开发

安装 Node.js 22.12 或更新版本后，在此目录运行：

```sh
npm ci
npm run dev
```

浏览器访问终端显示的地址。手机和电脑在同一个局域网时，可以用电脑的局域网 IP 加端口 `5173` 预览页面（需防火墙允许）。**普通局域网 HTTP 只用于布局预览，不能验证完整的 PWA 安装与 Service Worker。**

## 构建与检查

```sh
npm test
npm run build
npm run preview
```

`npm run build` 先由 Vite 构建 React，再生成带内容版本号的 `dist/sw.js`。构建产物在 `dist/`，使用 HTTPS 静态托管即可。不要直接双击 `index.html`，React 模块与 Service Worker 需要 HTTP 服务。Vite 开发模式不注册 Service Worker；请在构建预览或 HTTPS 部署上验证离线。

## 在手机安装

- iPhone / iPad：Safari 打开 HTTPS 链接 → 分享 → 添加到主屏幕；若出现“作为网页 App 打开”，保持开启。
- Android：在支持 PWA 的浏览器中打开 HTTPS 链接，使用“我的 → 把小鱼放在主屏幕”，或浏览器菜单中的“安装应用 / 添加到主屏幕”。按钮是否出现由浏览器决定。
- 从主屏幕图标启动，manifest 的 `display: standalone` 请求独立窗口。并非在普通浏览器标签里强行隐藏地址栏。
- 第一次必须联网加载并完成缓存；“我的 → 安装与离线”显示离线缓存状态。之后鱼缸、本机演示聊天、设置和记忆可离线使用。
- 新版本出现时顶部显示更新提示，用户选择后才激活并刷新。输入中的草稿尚未持久化，更新前先发送或保存。

## 代码结构

- `src/App.jsx`：React 页面与组件，状态由 React 管理，hash 路由支持浏览器返回。
- `src/styles.css`：默认手机样式；桌面展示居中的 App 画布。
- `src/model.js`：数据结构、恢复校验与演示回复。
- `src/usePWA.js`：安装提示、独立显示模式、离线就绪与更新。
- `public/manifest.webmanifest`：应用名称、图标、显示模式、快捷方式。
- `scripts/build-pwa.mjs` / `scripts/sw-template.js`：构建时离线资源表和 Service Worker。
- `tests/`：状态恢复、重置、Service Worker 缓存边界测试。

打包器使用 Rollup 官方 WebAssembly 发行版（通过 npm alias），避免本机原生扩展签名差异；仍由 Vite 执行构建。

## 当前边界

这是可安装的交互原型。未接入真实 AI、多人通讯、设备配网或传感器；人物与初始对话为示例。添加联系人和邀请仅保存在本机，不向他人发消息。主动程度和来访开关保存产品偏好，相关云端行为尚未实现。

使用 localStorage 保存昵称、日记、清澈度、置景、偏好、聊天和共同记忆。迁移同源旧版 `cybertank-v1` 数据；不同网址/浏览器之间不会自动迁移。安装后的存储共享情况由系统浏览器决定。清除数据会恢复初始状态。

Service Worker 只缓存已知前端静态文件，不缓存聊天 API、登录接口或跨源请求。以后接入真实用户数据，需要重新设计认证与离线数据边界。默认发布的预览为本人可见，手机需要使用相同的 ChatGPT 账号。

## 参考

- https://vite.dev/guide/
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Create_a_standalone_app

## 像素鱼缸 0.3

- 使用提供的像素小丑鱼原图；无边框水域中只有一条小鱼游动。
- 喂食、拉屎各打开一个独立日记页，填写心情和事情后保存。喂食会掉落鱼食，拉屎会在底部累积便便；日记直接显示全文和日期，不跳转。记录只在本机保存，最多保留最近 1,000 条；缸底最多绘制 60 个便便图形，总数继续保留。
- 运动、喝水、冥想，以及 More... 中的早睡、早起与最多 12 个自定义按钮，每次点击使清澈度提升 5 个百分点，最高 100%。
- 布置可调整模拟水温（影响游动速度）和光温（影响光色），购买并放置石头、房屋、水草。初始 100 个演示贝壳，不接入真实支付，购买不会扣款。
- 同源旧版本记录自动保留；新字段使用默认值。日记草稿暂存于当前页面会话，返回鱼缸再进入可继续填写，刷新或更新前请先保存。

## 交互更新 0.4

日记心情支持五种下拉选项和自定义。常驻小石头点击轮流显示三句话。消息页改为紧凑列表，今日相遇进入鱼缸及相同点（示例资料），新增小鱼本机预设对话。消息、我的导航与小林、阿屿头像使用提供的 PNG；共育图标和 Mori 头像暂待补充原文件。

## 共育水域 0.5

共育页使用与鱼缸同色的背景，遮罩不透明度为 1 − 双方清澈度的平均值 / 100。小林为演示数据，默认 80%，在 `friendClarity` 字段替换。小林在左、用户在右；发言只保存到本机，不模拟好友回复。原来的观察者历史单独保留，避免将 AI 回复伪装成好友发言。

输入框上方的石头与鱼缸中的石头复用 `src/components/TalkingStone.jsx` 和 CSS，包含眨眼和三句新台词。顶部石头日记展示指定的 12.6 内容。共育导航已换为重新上传的房屋，双方聊天头像分别使用刀鱼与小丑鱼。组件用法见 `src/components/TalkingStone-README.md`。
