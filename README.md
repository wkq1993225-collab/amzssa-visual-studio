# 卖家互助团 · AI 电商视觉工作台（AMZSSA Visual Studio）

> **专为跨境电商卖家（Amazon / Walmart / Wayfair / Temu / DTC 独立站）打造的零美工 AI 视觉生产工作台**  
> 由 **卖家互助团（AMZSSA）** 开源分享 · 基于 MIT 协议免费使用与二次开发

[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.10%2B%20(Optional%20CV%20Lock)-blue.svg)](requirements.txt)

---

## 一、核心亮点（为什么卖家团队都在用？）

1. **无限画布节点流（`/canvas`）· 零打字一键出全套图**
   - 内置 **4 条跨境电商标准节点流**（新品纯白底+场景+卖点三件套、竞品爆款图反推复刻、首尾帧开箱动态视频、主产品+色卡换色+软装道具多图高定）。
   - 拖入自家产品原图后，点击右上角 **「🚀 一键生成全部套图」** 即可并行极速出图，无需手写复杂英文提示词。
2. **四层材质与颜色 100% 锁死引擎（彻底告别塑料磨皮与色偏）**
   - **第 1 层 · 同角度 100% 原照片像素锁**：纯白底主图（**2 秒直出 2048×2048 纯 `#FFFFFF` + 接地阴影**）、套模板换景、竞品图反推默认开启本地 `IS-Net` 精抠与频率分离重光照，**产品本体一像素不交给 AI 重画**。
   - **第 2 层 · 跨角度 1:1 微距纹理切片**：网关自动从产品原图或 15cm 手机微距色卡裁出 `512×512` 无损织纹放大镜切片，配合 `2048px` 高清原图直传 + Pro 模型优先。
   - **第 3 层 · 软色度门控 CIE Lab 锁色**：成图后自动将发生轻微偏黄/偏灰的产品本体拉回原布料/原材质标准 `CIE Lab` 色度，同时 `0%` 误伤人像肤色、木质地板、绿植与抱枕。
   - **第 4 层 · 30 秒 SKU 材质指纹卡**：建一次永久全团队共享 `#HEX` 与 `CIE Lab` 色准，支持多角度套图与 1~8 色批量变体同景出图。
3. **52 套高转化独立站与多平台模板库（`/prompts`）**
   - 涵盖 6 大类（多平台纯白底、现代暖奢独立站、北美自然光生活方式、卧室床品织物、结构卖点与尺寸底图、短视频运镜模板），每张卡片支持 **「⚡ 套我家产品出图」** 一键弹窗出图。
4. **多角度同景、多件组合实景、爆款短视频拆解与多窗口并发**
   - 支持同一产品 2~6 个实拍角度 + 1~8 张色卡批量输出同一场景全套图；
   - 支持上传 TikTok / Reels 爆款视频自动 FFmpeg 抽帧 + 多模态 AI 拉片拆解镜头语言与一键复刻；
   - 支持局域网零密钥共享（API Key 仅保存在服务端 `.env`，团队同事浏览器打开即用，绝不暴露上游密钥）。

---

## 二、3 分钟快速启动指南

### 第 1 步：克隆仓库
```bash
git clone https://github.com/wkq1993225-collab/amzssa-visual-studio.git
cd amzssa-visual-studio
```

### 第 2 步：一键启动（Node.js 18+，零 `npm install` 即可运行！）
- **Windows**：直接双击 `Start-AMZSSA-Studio.bat`，或命令行运行 `node server.js 3000`
- **macOS / Linux**：运行 `bash start-amzssa-studio.sh`

浏览器自动打开 **`http://127.0.0.1:3000/canvas`**！

### 第 3 步：网页内可视化一键绑定模型与 API Key（v1.2.0 新增 · 全程免开记事本！）
首次打开网页会自动弹出 **「AI 模型与 API 密钥一键配置」** 窗口（也可随时点击顶部工具带 **「模型配置」** 按钮或按 `Alt+9` 打开）：
- 支持 **4 种零门槛接入方式**：`国内中转站（1个网址+1个Key全搞定）`、`Gemini 官方直连`、`OpenAI 官方直连（自动桥接 gpt-image-1 / dall-e-3）`、`双渠道高级混搭`；
- 下拉即可选主力生图模型与文字反推模型（也支持自定义模型 ID），内置 **「测试接口连通性」** 一键测速诊断，点击 **「保存并立即生效」** 后自动写入本地 `.env` 并 0 秒热生效，顶部红灯变绿灯即可直接生图！
*(如需让办公室局域网同事免安装共用，只需在弹窗左下角勾选「允许同办公室局域网同事共用（0.0.0.0）」并重启一次，同事浏览器打开 `http://你的局域网IP:3000/canvas` 即可，全程零密钥泄露。)*

---

## 三、（可选）开启本地 100% 像素锁 & 2 秒纯白底引擎

如果希望开启「2 秒直出 100% 原照片像素锁纯白底」「同角度零重绘换景」以及「CIE Lab 确定性锁色校准」，安装 Python 视觉依赖并放置开源分割模型 `isnet-general-use.onnx`（Apache-2.0）：

```bash
pip install -r requirements.txt
```
下载开源模型 `isnet-general-use.onnx`（约 170MB，可从 `danielgatis/rembg` Releases 获取）放入 `./models/isnet-general-use.onnx`（或在 `.env` 中通过 `AMZSSA_ISNET_MODEL_PATH` 指定路径）。

> 详细材质与颜色 100% 锁死操作规范、15cm 手机微距色卡拍摄技巧见：[docs/材质与颜色100%锁死实操指南.md](docs/材质与颜色100%锁死实操指南.md)

---

## 四、项目目录结构

```text
amzssa-visual-studio/
├── server.js                      # 零第三方依赖 Node.js 静态托管 + 密钥隔离反代 + 资产归档网关
├── amzssa_pixel_lock_worker.py    # 四层材质/颜色 100% 像素锁、2 秒纯白底与 CIE Lab 校准引擎
├── amzssa_sku_excel_parser.py     # SKU 资产 Excel 批量建档解析器
├── dist/                          # 开箱即用前端工作台（无限画布 / 快速生图 / 视频创作 / 模板库 / 我的资产）
├── presets/                       # 6 大类 52 套跨境电商与家居生活场景模板 JSON 真源
├── flow_bridge/                   # 可选模块：Google Flow 本地共享视频桥接网关
├── docs/                          # 材质锁死实操指南 & 多平台电商视觉尺寸规范
├── .env.example                   # 标准环境配置模板（不含任何真实密钥）
└── LICENSE                        # MIT 开源协议
```

---

## 五、开源协议与致谢

- 本项目由 **卖家互助团（AMZSSA）** 整理开源，基于 [MIT License](LICENSE) 免费开放使用、修改与商用；
- 无限画布前端底层架构源自优秀的开源项目 [`basketikun/infinite-canvas`](https://github.com/basketikun/infinite-canvas)（MIT License），特此致谢！
- 图像前景精准分离采用开源模型 [IS-Net / DIS](https://github.com/xuebinqin/DIS)（Apache-2.0）。
- 中文排版与去 AI 味高密度界面细节精校参考了 [unslop](https://github.com/heydamir/unslop)（Damir Sokolovsky `@heydamir`，遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 协议）与 [Impeccable](https://github.com/pbakaus/impeccable)（Apache-2.0）。
