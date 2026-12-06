# 52HZ / Cyber Tank — 项目分享包

这是 React + Vite 的手机优先 PWA 原型，包含最新的鱼缸、共育、消息、设置页面，以及无眼白、豆豆眼版小石头组件。

## 继续开发

需要 Node.js 22.12 或更新版本（配套 npm）。解压后在 cyber-tank-pwa 文件夹打开终端：

```sh
npm ci
npm run dev
```

打开终端提示的网址。第一次 npm ci 需要联网；它会按 package-lock.json 安装 React、Vite 等依赖。本包不含 node_modules，不代表源码不需要依赖。

## 只预览，不安装 npm 依赖

包内 dist/ 是已构建好的静态网页。可以直接上传到支持 HTTPS 的静态托管服务；部署内容是 dist 内的文件。

如果电脑已有 Python 3，也可以在解压后的项目目录运行：

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

然后打开 http://localhost:8080 。Windows 如没有 python3 命令可改为 python。
不要直接双击 HTML；页面模块和 PWA 需要 HTTP/HTTPS 服务。
手机 PWA 安装需使用 HTTPS 地址，普通局域网 HTTP 仅适合布局预览。

## 修改后重新构建

```sh
npm test
npm run build
```

构建会更新 dist/ 和离线缓存版本；不要仅改 dist，正式源码在 src/。

## 石头组件

src/components/TalkingStone.jsx
src/components/TalkingStone.css
src/components/TalkingStone-README.md

前两个文件放在同一目录即可引用，含自动眨眼、三句台词轮播和对话气泡，不需要图片或 AI API。

## 包含与边界

包含源码、素材、依赖清单和锁文件、测试、构建脚本、dist 成品。不包含 node_modules、Git 历史、开发缓存、托管账号配置或用户浏览器里的日记与聊天。
这是本机演示原型；尚未接入真实多人聊天、AI、硬件或支付。对方解压运行得到独立的本机数据；不会同步你已输入的内容。共育页小林清澈度为 80% 演示值。
