# 个人展示单页

极简风格单页：英雄区（个人照片与信息）+ 照片轮播 + AI 对话 + 社交链接，纯 HTML/CSS/JS，无框架，可全部用 CDN 或本地文件。

## 使用方式

- 直接用浏览器打开 `index.html` 即可。
- 或本地起静态服务（如 `npx serve .`）后访问。

## 自定义

### 英雄区（个人照片与信息）

在 `index.html` 的 `.hero-section` 中修改：

- **个人照片**：将 `.hero-photo` 的 `src` 改为你的头像/个人照地址（建议正方形，如 280×280 或更大，会按圆形裁剪）。
- **姓名**：修改 `.hero-name` 内的文字（如「你的姓名」→ 你的名字）。
- **职业/身份**：修改 `.hero-profession` 内的文字。
- **年龄**：修改 `.hero-age` 内的数字或文案（如「年龄 · 25」）。
- **爱好**：修改 `.hero-hobbies` 内的文字，用「 · 」分隔多项（如「摄影 · 阅读 · 旅行 · 音乐」）。

### 照片轮播

在 `index.html` 中替换 `.carousel-slide` 里的 `img` 的 `src` 为你的图片地址（本地路径或 URL）。可增删 `.carousel-slide` 块，并在 `js/app.js` 里无需改数量（由 DOM 自动计算）。

### 背景主题

- **浅灰背景**（默认）：适合照片偏亮、色彩丰富。`<body>` 不加类即可。
- **纯黑背景**：适合照片偏暗、氛围感强。在 `<body>` 上增加类名 `theme-dark`：
  ```html
  <body class="theme-dark">
  ```

### 社交链接

在 `index.html` 的 `.social-item` 中修改各 `<a href="...">` 的 `href`、`aria-label`、`title`，以及其内 `.social-label` 的文字。可增删社交项，保持结构一致即可。

### AI 对话

当前为前端模拟回复。接入真实 AI 时，在 `js/app.js` 中把 `mockAiReply(userText, callback)` 的调用改为你的接口请求，在收到回复后执行 `callback(replyText)` 即可；保留 `addLoading` / `removeLoading` 和 `addMessage('ai', reply)` 的调用方式。

## 文件结构

```
yxg/
├── index.html      # 单页结构
├── css/
│   └── style.css   # 样式（留白、轮播、对话、社交、全端适配）
├── js/
│   └── app.js      # 轮播逻辑、对话逻辑
└── README.md
```

## 技术说明

- 无构建、无框架，仅用原生 JS。
- 轮播：淡入淡出、hover 暂停、指示器点击、桌面端左右箭头、移动端左右滑动。
- 对话：用户/AI 气泡、回车发送、清空、加载三点动画、回到底部按钮。
- 全端适配：电脑 / 平板 / 手机，通过媒体查询与 vh 比例控制留白与布局。

## 常见错误与解决

| 现象 | 可能原因 | 解决办法 |
|------|----------|----------|
| **图片/头像不显示** | 文件名或路径与 `index.html` 里 `src` 不一致 | 确认 `images` 文件夹下文件名、扩展名（如 `.jpg` / `.JPG`）与代码中一致；刷新页面。 |
| **双击 index.html 打开后样式或图片异常** | 部分浏览器对 `file://` 协议限制本地资源 | 用本地服务器打开：在项目根目录执行 `npx serve .`，再访问终端里提示的地址（如 http://localhost:3000）。 |
| **运行 TTS 服务时报「`&&` 不是有效语句分隔符」** | 在 PowerShell 中使用了 `&&` | Windows PowerShell 请用分号：`cd d:\zhuomian\yxg\server; node index.js`，或先 `cd server` 再单独执行 `node index.js`。 |
| **报「无法将 node 识别为 cmdlet/命令」** | 未安装 Node.js 或未加入系统 PATH | 安装 [Node.js](https://nodejs.org/) 并确保安装时勾选“添加到 PATH”；或在“环境变量”里把 node 所在目录加入 PATH。 |
| **TTS 接口返回 500 / 未配置** | 未配置火山引擎鉴权 | 在 `server` 目录下配置 `.env`（或环境变量）中的 `APPID`、`RESOURCE_ID`、`AUTHORIZATION`。 |
