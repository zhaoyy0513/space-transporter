# Role & Goal
你是一位资深的全栈独立开发者，精通现代 React 栈。请为我构建一个名为 "LAN-Chat" 的纯本地局域网（LAN）即时通讯与文件互传 Web 应用。
核心痛点：解决市面上局域网互传软件将“文字/剪贴板内容包装成 txt 文件下载”的割裂体验。
核心目标：像微信网页版一样，实现无缝的“文字气泡互传”与“多媒体/文件直接预览与无感接收”。

## 1. 技术栈要求 (Technical Stack)
- skill：可以参考使用ui-ux-pro-max这个skill来生成代码
- Core: React 18 (Functional Components, Custom Hooks), Vite
- State Management: Zustand (用于全局管理 WebSocket 实例、连接状态、聊天记录列表)
- Styling: Tailwind CSS
- UI Components: Shadcn-ui (按需引入极简风格组件，必须支持深色模式 Dark Mode)
- Icons: Lucide React
- Real-time Protocol: 原生 WebSockets (纯前端模拟，或使用极其轻量的 Node.js ws 库作为本地服务端)

## 2. 核心交互与 UI 布局 (UI & UX)
界面采用单页响应式设计 (SPA)，必须完美兼容 Windows 桌面端浏览器与 iPhone (Safari) 移动端。

### A. 初始连接视图 (Initialization View)
- 页面中心展示一个具有玻璃拟物化 (Glassmorphism) 或极简现代感的动态卡片。
- **作为服务端 (如 PC 端)：** 后台启动 WebSocket 服务，并在界面中心生成一个精美的二维码（内容为当前局域网 IP 与端口，例如 ws://10.102.129.226:8888）。
- **作为客户端 (如手机端)：** 提供“扫码连接”按钮与“手动输入局域网 IP”的输入框。
- 连接握手成功后，使用 Framer Motion 或原生 CSS 动画平滑过渡到聊天室视图，禁止整页刷新。

### B. 聊天室视图 (Chat Room View)
UI 严格复刻现代 IM 软件（如微信/Telegram）的直觉设计：
- **顶部 Header：** 显示当前状态（🟢 已连接 / 🔴 断开），展示对方设备标识，提供一个“断开连接”按钮。
- **中部消息流 (Message List)：** - 采用经典的左右气泡布局（自己发在右侧，对方发在左侧），支持 `useRef` 自动滚动到最新消息。
  - **文本气泡：** 直接渲染文本。每条文本消息气泡旁边悬浮一个“一键复制” Icon。
  - **图片/视频气泡：** 拦截文件流，直接在气泡内渲染 `<img />` 或 `<video>` 预览。点击图片支持全屏放大查看 (Lightbox 交互)。
  - **通用文件气泡：** 显示文件名、格式 Icon、大小，并附带一个漂亮的“下载”按钮（点击后触发 Blob URL 纯前端下载机制）。
- **底部输入区 (Input Area)：**
  - 左侧 `+` 号按钮：唤出 Shadcn Popover 菜单（包含 [发送图片/视频]、[发送文件]）。
  - 中间：自适应高度的 `<textarea>`。必须监听 `onPaste` 事件，支持直接 `Ctrl+V` 粘贴剪贴板中的图片文件并发送。
  - 右侧：发送按钮 (支持 `Enter` 发送，`Shift+Enter` 换行)。

## 3. 关键细节功能 (Technical Details)
- **零外部依赖：** 数据绝对禁止上传到任何外网云端，所有 Blob / ArrayBuffer 必须在局域网内存中闭环流转。
- **发送进度与状态：** 发送大文件时，气泡内需展示 Shadcn 的 Progress 组件实时进度。
- **断线重连机制：** 使用 `useEffect` 监听 WebSocket 的 `onclose` 事件，断开时界面顶部飘红提示“正在尝试重连...”，并具备指数退避重连逻辑。

## 4. 交付要求
请一步步输出完整的 React 源码结构。
1. 先给出 `package.json` 需要安装的依赖。
2. 给出 Zustand 的 Store 代码 (`useChatStore.ts`)。
3. 给出主要页面的完整 React 组件代码。
确保代码逻辑严谨，Hooks 依赖数组正确，无内存泄漏。