# Google Flow 本地共享桥接网关（可选模块）

本模块用于将本地已登录的 Google Flow 浏览器会话桥接至 **卖家互助团 · AI 电商视觉工作台**，支持团队排队生成短视频（含超过 15 秒自动尾帧续拍 + FFmpeg 拼接）。

1. 复制 `bridge.config.example.json` 为 `bridge.config.json`；
2. 按需在根目录 `.env` 设置 `FLOW_BRIDGE_URL=http://127.0.0.1:8788` 与 `FLOW_BRIDGE_TOKEN`；
3. 运行 `node flow_bridge/flow_canvas_bridge.js` 启动。
