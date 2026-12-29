# AERVANE K65 — 产品展示 · Visual Coding 3D 场景 · 困难 — 验收 rubric

> **计分规则：** 32 条全部为是/否判定；任一条为否即不通过。自动项以 reference 的 verify 结果为准，视觉复核项需验收人查看 inputs/reference 截图并填写是/否；不允许部分得分。

## 如何执行

```powershell
cd reference
pnpm install
pnpm build
pnpm test
pnpm verify          # 自动项 + 证据，写入 ../docs/evidence/verify.json
pnpm serve 4173      # 手工视觉复核：http://127.0.0.1:4173/
```

自动项以 `docs/evidence/verify.json` 的 `PASS` 为准；`MANUAL` 项由验收人查看对应截图/文档后填“是/否”。任何一项为“否”即整题不通过。

## 总览

| 组 | 条数 | 说明 |
| --- | ---: | --- |
| P | 6 | 来源、包装、授权、确定性、去重 |
| V | 7 | 视觉构图、键位、配色、材质、移动端 |
| F | 12 | 交互、URL、键盘、可访问性、退化与数据驱动 |
| Q | 7 | 测试、构建、数量、渲染开销、干净环境 |
| **合计** | **32** | 全部为是/否 |

## P. 来源、包装与权利

### P1 · 四部分齐全且同仓

**判定条件（是/否）：** 同一仓库/目录内存在：原始需求（含三轮演进）、输入素材（设计稿+数据+参考帧）、可运行参考成品与构建说明、验收 rubric；README 用路径表逐项索引。

**检查方法：** 检查 brief/、inputs/、reference/、rubric/ 与 README 路径表；目录内不得只有截图或只有说明。

**证据/位置：** README.md；brief/original-request.md；inputs/README.md；reference/README.md；rubric/acceptance.md

### P2 · 授权覆盖训练、评测、改写与再分发

**判定条件（是/否）：** 代码 MIT；题目文本、设计稿、数据、参考帧、rubric 为 CC BY 4.0；AUTHORIZATION.md 明确许可复制、AI 模型训练、评测、修改与再分发；无 NC/ND/NoAI 条款。

**检查方法：** 逐文件核对 LICENSE、LICENSE-ASSETS.md、AUTHORIZATION.md、THIRD_PARTY_NOTICES.md。

**证据/位置：** LICENSE；LICENSE-ASSETS.md；AUTHORIZATION.md；THIRD_PARTY_NOTICES.md

### P3 · 无受限内容与外部素材

**判定条件（是/否）：** 无真实品牌/型号/商标、无真实客户或个人信息、无生产数据、无有效凭证；三维几何、图例、纹理、徽标全部由代码生成；不含外部图片、模型、音频或字体文件。

**检查方法：** 仓库清单与关键字检索；检查 inputs/reference 与 dist 的请求；确认产品为虚构概念产品。

**证据/位置：** inputs/data/product.json 的 disclosure；docs/provenance.md；verify 的同源请求检查

### P4 · 来源如实披露

**判定条件（是/否）：** README、SOURCES_AND_LICENSES.md 与 docs/provenance.md 明确说明：原创合成题面，AI 代理实际制作，品牌与产品为虚构；不声称真实委托、具名从业者、真实客户或已获验收。

**检查方法：** 阅读三份来源文档；核对无“真实委托脱敏”“人类设计师制作”等反向陈述。

**证据/位置：** SOURCES_AND_LICENSES.md；docs/provenance.md；README.md

### P5 · 输入确定性与离线运行

**判定条件（是/否）：** inputs/data 为唯一数据源；reference/public/data 与其逐字节一致；inputs/SHA256SUMS 校验通过；依赖锁文件随仓；页面运行时不访问外网。

**检查方法：** 运行 reference 的 verify：哈希、字节比较、浏览器请求日志；npm/pnpm lockfile 存在。

**证据/位置：** inputs/SHA256SUMS；reference/pnpm-lock.yaml；docs/evidence/verify.json

### P6 · 场景、题型与去重

**判定条件（是/否）：** 本题为「产品展示 · Visual Coding 3D 场景 · 困难」，主题是虚构紧凑型机械键盘 K65；不与其他单共用产品、数据、模型、截图或题面；不属于建筑漫游、数据可视化、抽象几何或已存在品牌。

**检查方法：** 核对 brief 场景与题型；检索仓库内素材指纹；与团队公开的 3D 题包（建筑漫游、展厅、抽象几何、地形等）对比主题与几何/数据来源。

**证据/位置：** brief/original-request.md；docs/dedup.md；inputs/SHA256SUMS

## V. 视觉

### V1 · 1440×900 默认构图

**判定条件（是/否）：** 默认状态（graphite / aster / 合拢 / 无标注）下产品投影完整落在舞台内，左右留白 ≥24 px，产品宽度占舞台宽度 82%–96%，标题不覆盖产品。

**检查方法：** 运行 verify 读取 window.__AERVANE__.bounds() 与 stage 尺寸；对照 inputs/reference/hero-1440x900.png。

**证据/位置：** inputs/reference/hero-1440x900.png；docs/evidence/verify.json

### V2 · 键位与图例完整

**判定条件（是/否）：** 默认状态恰好渲染 68 个键帽与 67 个非空图例；行列与 layout.json 一致，无缺键、重叠或明显错位。

**检查方法：** verify 读取 stats().keyCount / legendCount；对照输入图与截图检查空格、ESC/ENTER、修饰键区。

**证据/位置：** inputs/design/blueprint-top.svg；inputs/reference/hero-1440x900.png；verify stats

### V3 · 三套配色与轴体颜色

**判定条件（是/否）：** 三种配色的 case/keycap/modifier/accent 与 product.json 完全一致；切换轴体后 stem 颜色相应变化；三张配色截图与一张 SUMMIT 截图可见差异。

**检查方法：** verify 逐个切换并比对 stats().palette 与数据；视觉复核截图。

**证据/位置：** inputs/reference/hero-1440x900.png；inputs/reference/lunar-1440x900.png；inputs/reference/abyss-1440x900.png；verify.json

### V4 · 解剖视图构图与层序

**判定条件（是/否）：** t=1 时 7 层按 bottom→keycaps 分离；偏移为 0 / 0.38 / 0.58 / 0.78 / 1.15 / 1.75 / 2.45 u；产品完整在舞台内、左右留白 ≥16 px；大字标题不遮挡模型。

**检查方法：** verify 读取 stats().layerY 与 bounds()；对照 inputs/reference/exploded-1440x900.png。

**证据/位置：** inputs/reference/exploded-1440x900.png；inputs/design/exploded-stack.svg；verify.json

### V5 · 图例可读性

**判定条件（是/否）：** 1440×900 默认状态下至少 10 个图例（含 ESC、ENTER、SHIFT）在 1:1 截图可辨认；文字方向正确，无镜像或上下颠倒。

**检查方法：** 人工查看 inputs/reference/hero-1440x900.png；必要时放大键帽区。

**证据/位置：** inputs/reference/hero-1440x900.png

### V6 · 材质、光照与表面质量

**判定条件（是/否）：** 外壳呈阳极氧化铝的金属高光；键帽为哑光 PBT；Gasket 为橙色硅胶；轴体与 PCB 在解剖状态可分辨；有接触阴影；参考帧中无可见 z-fighting、破面或明显锯齿。

**检查方法：** 人工查看 hero 与 exploded 截图；若加热材质，以是否仍能区分五类材质为准。

**证据/位置：** inputs/reference/hero-1440x900.png；inputs/reference/exploded-1440x900.png

### V7 · 390×844 移动端

**判定条件（是/否）：** 390×844 下无横向滚动；舞台、产品、配色/轴体/解剖/标注控件与底部按钮可达；产品完整落在舞台内；标题不遮挡；面板可纵向滚动。

**检查方法：** verify 设置 390×844，检查 scrollWidth、bounds、按钮可见性；对照 inputs/reference/mobile-390x844.png。

**证据/位置：** inputs/reference/mobile-390x844.png；verify.json

## F. 功能

### F1 · 旋转、缩放与复位

**判定条件（是/否）：** 拖动 ≥120 px 使方位角变化 ≥0.2 rad；滚轮使相机距离变化 ≥8%；双击恢复默认方向与距离（误差 ≤2%）；平移禁用。

**检查方法：** Playwright 真实鼠标拖动/滚轮/双击，读取 stats().camera；确认 controls.enablePan=false。

**证据/位置：** docs/evidence/verify.json 的 orbit 检查

### F2 · 配色切换

**判定条件（是/否）：** 三个配色 radio 均可操作；点击后 state、scene palette、URL 与 checked 状态同步；任意时刻仅一个配色被选中。

**检查方法：** 依次点击 label/radio；比对 state().colorway、stats().palette 与 URL 参数。

**证据/位置：** docs/evidence/verify.json；URL 示例

### F3 · 轴体切换与价格

**判定条件（是/否）：** ASTER 显示 ¥1,299，SUMMIT 显示 ¥1,399；价格同时出现在 DOM 与 state().price；stem 颜色为对应轴体颜色；轴体说明随选择变化。

**检查方法：** 点击两个轴体选项；读取 #price、state().price、stats().palette.stem、#switch-desc。

**证据/位置：** docs/evidence/verify.json

### F4 · 解剖视图切换

**判定条件（是/否）：** 解剖按钮在 0↔1 间切换；t=1 时七层偏移精确；t=0 全部归零；aria-pressed、按钮文案与 URL 同步；动画最终到位（减少动效时立即到位）。

**检查方法：** 点击 #explode；轮询 stats().explodeT 与 layerY；再次点击验证归零。

**证据/位置：** docs/evidence/verify.json

### F5 · 结构标注

**判定条件（是/否）：** 4 个模型 pin 与 4 个面板 chip 均可点击；展示对应 title/body/index；再点或关闭/Esc 可隐藏；激活态在 pin、chip 与 detail 间同步；pin 不越出舞台。

**检查方法：** 点击 gasket 的 pin 与 chip；读取 #detail 可见性与文本；点击关闭；检查 active 类。

**证据/位置：** docs/evidence/verify.json；inputs/reference/exploded-1440x900.png

### F6 · URL 状态往返

**判定条件（是/否）：** 打开 ?color=abyss&switch=summit&exploded=1&hotspot=switch 后状态与 URL 一致；刷新保持；非法 color/switch/exploded/hotspot 回退默认且不报错。

**检查方法：** 带参数 goto、reload；读取 state 与 location.search；再访问非法参数组合。

**证据/位置：** docs/evidence/verify.json

### F7 · 键盘快捷键

**判定条件（是/否）：** 1/2/3 切换配色，E 切换解剖，R 复位，Esc 关闭标注；带 Ctrl/Alt/Meta 或在输入控件聚焦时不触发。

**检查方法：** Playwright keyboard.press；读取 state 与 camera；聚焦 radio 后按 E 验证不触发。

**证据/位置：** docs/evidence/verify.json

### F8 · 复制配置链接

**判定条件（是/否）：** 复制按钮把当前完整 URL（含状态参数）写入剪贴板；成功后按钮显示「已复制」约 1.8 s；失败显示「复制失败」且无未捕获异常。

**检查方法：** 授予 clipboard 权限，点击 #copy，读取 navigator.clipboard.readText 与按钮文本。

**证据/位置：** docs/evidence/verify.json

### F9 · 可访问性与减少动效

**判定条件（是/否）：** fieldset/legend 与原生 radio 语义；按钮 aria-pressed；价格 aria-live；可见 focus；所有控件有可读标签；prefers-reduced-motion 下解剖立即到位、无过渡；无键盘陷阱。

**检查方法：** DOM/axe 式人工审查 + Playwright 键盘遍历；emulate reducedMotion 并点击解剖。

**证据/位置：** docs/evidence/verify.json；reference/index.html

### F10 · WebGL2 退化路径

**判定条件（是/否）：** 禁用 WebGL2 时显示可读的 fallback 提示；面板价格/配色/轴体仍能操作并更新 URL；页面不崩溃。

**检查方法：** Playwright 注入脚本使 webgl/webgl2 的 getContext 返回 null，重载后检查 #fallback、state、#price。

**证据/位置：** docs/evidence/verify.json

### F11 · 无外部请求与运行时错误

**判定条件（是/否）：** 运行时只有同源静态资源与 data/*.json 请求；无 console error、无 pageerror；不写 cookie/localStorage；无 Service Worker。

**检查方法：** verify 监听 request/console/pageerror；检查 document.cookie、localStorage.length、navigator.serviceWorker。

**证据/位置：** docs/evidence/verify.json

### F12 · 数据驱动而非硬编码

**判定条件（是/否）：** 把 product.json 的 basePrice 改为 1500（不改代码）后重载，页面显示 ¥1,500；修改配色 hex 或轴体价格也应生效。

**检查方法：** verify 用 Playwright route 替换 /data/product.json 后重载，读取 #price 与 state().price。

**证据/位置：** docs/evidence/verify.json

## Q. 定量结果

### Q1 · 单元测试

**判定条件（是/否）：** reference 的 pnpm test 全部通过（当前 19 项：数据/配置/布局）。

**检查方法：** pnpm test；结果写入 docs/evidence/unit-tests.txt。

**证据/位置：** docs/evidence/unit-tests.txt；docs/evidence/verify.json

### Q2 · 构建与包体

**判定条件（是/否）：** pnpm build 成功；dist 的 JS gzip ≤180 KB，CSS gzip ≤8 KB。

**检查方法：** 读取 dist/assets/*.js、*.css 并 gzip 后计量；记录构建日志。

**证据/位置：** docs/evidence/build.txt；docs/evidence/verify.json

### Q3 · 数量

**判定条件（是/否）：** 68 个键帽、67 个 legend、7 个层、4 个 hotspot、3 个配色、2 个轴体；与输入数据一致。

**检查方法：** verify 读取 stats 与 product.json/layout.json。

**证据/位置：** docs/evidence/verify.json

### Q4 · 渲染开销

**判定条件（是/否）：** 默认 1440×900：draw calls ≤30、triangles ≤260,000；无每帧新建几何体/材质。

**检查方法：** verify 读取 renderer.info.render 与 memory；用 frame 计数确认对象数稳定。

**证据/位置：** docs/evidence/verify.json

### Q5 · 层偏移精确

**判定条件（是/否）：** t=1 时七层偏移严格等于 [0, 0.38, 0.58, 0.78, 1.15, 1.75, 2.45] u；t=0 时全为 0。

**检查方法：** verify 读取 stats().layerY；对照 inputs/data/layers.json。

**证据/位置：** docs/evidence/verify.json；inputs/data/layers.json

### Q6 · 布局几何

**判定条件（是/否）：** 5 行均恰好 16u；68 键；键帽间隙 0.14u；无重叠；空格 7u；ESC/ENTER 为强调键。

**检查方法：** pnpm test 的 data/layout 测试；对照 inputs/design/blueprint-top.svg。

**证据/位置：** docs/evidence/unit-tests.txt；inputs/data/layout.json

### Q7 · 干净环境可复现

**判定条件（是/否）：** 删除 node_modules 与 dist 的干净副本中，pnpm install --frozen-lockfile、pnpm build、pnpm test、pnpm verify 均成功；运行时 0 外网请求。

**检查方法：** 按 docs/clean-run.md 执行并记录日志；verify 的无外网请求项同时通过。

**证据/位置：** docs/evidence/clean-run.txt；docs/clean-run.md

## 验收记录

| 项 | 是/否 | 检查人 | 日期 | 备注/证据 |
| --- | --- | --- | --- | --- |
| P1 |  |  |  |  |
| P2 |  |  |  |  |
| P3 |  |  |  |  |
| P4 |  |  |  |  |
| P5 |  |  |  |  |
| P6 |  |  |  |  |
| V1 |  |  |  |  |
| V2 |  |  |  |  |
| V3 |  |  |  |  |
| V4 |  |  |  |  |
| V5 |  |  |  |  |
| V6 |  |  |  |  |
| V7 |  |  |  |  |
| F1 |  |  |  |  |
| F2 |  |  |  |  |
| F3 |  |  |  |  |
| F4 |  |  |  |  |
| F5 |  |  |  |  |
| F6 |  |  |  |  |
| F7 |  |  |  |  |
| F8 |  |  |  |  |
| F9 |  |  |  |  |
| F10 |  |  |  |  |
| F11 |  |  |  |  |
| F12 |  |  |  |  |
| Q1 |  |  |  |  |
| Q2 |  |  |  |  |
| Q3 |  |  |  |  |
| Q4 |  |  |  |  |
| Q5 |  |  |  |  |
| Q6 |  |  |  |  |
| Q7 |  |  |  |  |

> 本 rubric 由 AI 代理依据工业设计评审与前端验收惯例起草；未声称由具名人类专家撰写或签署。验收人可按同一条件独立复核。

