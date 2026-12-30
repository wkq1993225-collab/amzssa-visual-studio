@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".env" (
  echo [提示] 未检测到 .env 文件，已自动从 .env.example 复制，请编辑 .env 填入你的 API Key！
  copy /Y ".env.example" ".env" >nul
)
set CANVAS_BIND_HOST=127.0.0.1
echo 正在启动 卖家互助团 · AI 电商视觉工作台 (http://127.0.0.1:3000) ...
start "" "http://127.0.0.1:3000/canvas"
node server.js 3000
pause
