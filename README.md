# AERVANE K65

**一道「产品展示 · Visual Coding 3D 场景 · 困难」题**  
虚构的 65% 铝合金机械键盘 **K65**：68 键、CNC 6061/6063 铝壳、Gasket 悬浮内胆、三套阳极配色、
两颗线性/段落轴体，可旋转、可缩放、可分层解剖，并对配色、轴体、价格与结构标注实时联动。

![AERVANE K65 — default 1440×900](inputs/reference/hero-1440x900.png)

> **来源先说清：** 本题是**原创合成**的题面与成品，由 **AI 代理**实际编写/生成；品牌、产品、价格、
> 参数与反馈均为**虚构**，不是真实委托的脱敏，也没有具名人类设计师/工程师参与。详见
> [`SOURCES_AND_LICENSES.md`](SOURCES_AND_LICENSES.md) 与 [`docs/provenance.md`](docs/provenance.md)。

## 四部分在哪里

| 客户要求的四部分 | 路径 | 内容 |
| --- | --- | --- |
| 1. 原始需求（可含多轮演进） | [`brief/original-request.md`](brief/original-request.md) | 三轮委托：发布页 → 结构/交互复核 → 工程验收口径；含客户反馈口吻与明确的边界 |
| 2. 输入素材 | [`inputs/README.md`](inputs/README.md) | 5 张原创 SVG 设计稿（顶视 68 键图纸、7 层爆炸图、桌面/移动线框、材质与色板）；`product.json` / `layout.json` / `layers.json`；4 张 1440×900 参考帧与 1 张 390×844 移动帧；视觉/交互规范；SHA-256 清单 |
| 3. 参考成品 | [`reference/README.md`](reference/README.md) | Three.js 0.188 + TypeScript + Vite；68 键程序化建模、单一合并图例 atlas、PBR 材质、PMREM 环境、阴影、Gasket/轴体/PCB 分层、URL 状态、键盘快捷键、WebGL2 退化、19 项单元测试与浏览器验收 |
| 4. 验收 rubric | [`rubric/acceptance.md`](rubric/acceptance.md)、[`rubric/rubric.json`](rubric/rubric.json) | 32 条纯是/否：来源与包装 6、视觉 7、功能 12、定量 7；每条含判定条件、检查方法与证据位置 |

补充：`docs/traceability.md`（brief 条款 → 实现 → 自动检查 → 截图）、`docs/verification.md`
（本机真实运行记录）、`docs/evidence/`（验证输出）、`docs/clean-run.md`（干净副本复跑步骤）、
`docs/dedup.md`（场景与去重说明）。

## 最短上手

要求 Node.js 22.12+（本包在 24.14.0 验证）、pnpm，以及支持 WebGL2 的 Chrome/Edge。

```powershell
cd reference
pnpm install
pnpm build
pnpm serve 4173        # http://127.0.0.1:4173/
```

或者直接跑自动化验收（需要本机 Chrome；`playwright-core` 不下载浏览器，可用
`CHROME_PATH` 指向可执行文件）：

```powershell
cd reference
pnpm test              # 19 项数据/配置/布局单测
pnpm verify            # 自动项 + 证据，写入 ../docs/evidence/verify.json
```

`pnpm verify` 会把 `V5`/`V6` 留作 `MANUAL`（需要人看参考帧判断图例可读性与材质），
其余 P/V/F/Q 项由脚本给出 PASS/FAIL。**任何一条为“否”即整题不通过。**

## 这道题是什么

- **场景**：深色产品摄影棚。产品放在带径向透明边的地面上，一盏主光 + 冷色轮廓光 +
  暖色补光；ACES tone mapping；金属、哑光 PBT、硅胶、轴体、PCB 在画面中可区分。
- **产品**：320 × 111 × 28 mm、780 g、68 键、5 行 × 16u；两枚强调键 ESC/ENTER；空格 7u。
- **三套配色**：石墨 / 月岩 / 深海；每套含 case / keycap / modifier / accent 四个角色。
- **两颗轴体**：ASTER 线性 45 gf、2.0 mm 预行程、3.6 mm 总行程；SUMMIT 段落 55 gf、
  2.0 mm 预行程、3.8 mm 总行程；SUMMIT +¥100。
- **解剖**：键帽 → 上壳 → 轴体 → Gasket → 定位板 → PCB → 下壳，七层按
  0 / 0.38 / 0.58 / 0.78 / 1.15 / 1.75 / 2.45 u 展开。
- **标注**：4 个 hotspot（CNC 铝壳、Gasket、五脚热插拔轴座、PBT 键帽）；pin 与面板 chip
  都可打开同一张说明卡。
- **状态**：`?color=…&switch=…&exploded=0|1&hotspot=…`；刷新/分享保持；复制按钮写入当前 URL。
- **可访问性**：fieldset/legend、原生 radio、aria-pressed、价格 aria-live、Esc 关闭、键盘 1/2/3/E/R，
  `prefers-reduced-motion` 下解剖立即到位；WebGL2 不可用时保留面板与文字退化路径。
- **运行边界**：纯前端、无后端、无登录、无网络请求（只读取同源 `data/*.json`）、无外部模型/
  贴图/字体/音频；系统字体栈。

## 本机验证摘要

以下是在当前交付源码上的真实运行记录；细节与命令输出见 [`docs/verification.md`](docs/verification.md)
和 [`docs/evidence/`](docs/evidence/)。

- `pnpm test`：**19/19**（数据/配置/布局）。
- `pnpm verify`：**30 PASS / 0 FAIL / 2 MANUAL**；`MANUAL` 仅 V5（图例可读）与 V6（材质/光照）
  的视觉复核；见 `verify.json`。
- 构建：JS **163.5 KB gzip**、CSS **3.7 KB gzip**（阈值 180 KB / 8 KB）。
- 默认 1440×900：**20 draw calls / 237,136 triangles**（阈值 30 / 260,000）；14 geometries、
  8 textures 在连续帧中不增长。
- 干净副本：`pnpm install --frozen-lockfile → pnpm build → pnpm test → pnpm verify` 全部通过；
  运行时 0 外网请求；详见 `docs/evidence/clean-run.txt`。
- 本机浏览器：Chromium headless (SwiftShader)；真机、Safari/Firefox、硬件 GPU 帧率未验证。

## 权利

- 代码 **MIT**（`LICENSE`）；题面、数据、设计稿、参考帧、rubric、文档与证据 **CC BY 4.0**
  （`LICENSE-ASSETS.md`）。
- `AUTHORIZATION.md` 明确许可复制、AI 模型训练/评测、修改、衍生与再分发（含商业用途）。
- 第三方依赖：three.js 0.188.0（MIT）、Vite 8.4.6（MIT）、TypeScript 7.1.2（Apache-2.0）、
  Vitest 5.1.2（MIT）、playwright-core 1.66.1（Apache-2.0）；源码依赖由 pnpm 安装，
  `reference/dist/` 的构建产物打包了 three.js（MIT）；许可证与角色见
  `THIRD_PARTY_NOTICES.md`。
- 无真实品牌/客户/个人信息/生产数据/凭证；所有视觉内容为程序化生成或本题原创 SVG/PNG。
