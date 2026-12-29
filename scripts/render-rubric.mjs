#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const rubric = JSON.parse(fs.readFileSync(path.join(root, 'rubric', 'rubric.json'), 'utf8'));

const lines = [];
lines.push(`# ${rubric.title} — 验收 rubric`);
lines.push('');
lines.push(`> **计分规则：** ${rubric.scoring}`);
lines.push('');
lines.push('## 如何执行');
lines.push('');
lines.push('```powershell');
lines.push('cd reference');
lines.push('pnpm install');
lines.push('pnpm build');
lines.push('pnpm test');
lines.push('pnpm verify          # 自动项 + 证据，写入 ../docs/evidence/verify.json');
lines.push('pnpm serve 4173      # 手工视觉复核：http://127.0.0.1:4173/');
lines.push('```');
lines.push('');
lines.push('自动项以 `docs/evidence/verify.json` 的 `PASS` 为准；`MANUAL` 项由验收人查看对应截图/文档后填“是/否”。任何一项为“否”即整题不通过。');
lines.push('');
lines.push('## 总览');
lines.push('');
lines.push('| 组 | 条数 | 说明 |');
lines.push('| --- | ---: | --- |');
lines.push('| P | 6 | 来源、包装、授权、确定性、去重 |');
lines.push('| V | 7 | 视觉构图、键位、配色、材质、移动端 |');
lines.push('| F | 12 | 交互、URL、键盘、可访问性、退化与数据驱动 |');
lines.push('| Q | 7 | 测试、构建、数量、渲染开销、干净环境 |');
lines.push('| **合计** | **32** | 全部为是/否 |');
lines.push('');
for (const group of rubric.groups) {
  lines.push(`## ${group.id}. ${group.name}`);
  lines.push('');
  for (const item of group.items) {
    lines.push(`### ${item.id} · ${item.title}`);
    lines.push('');
    lines.push(`**判定条件（是/否）：** ${item.condition}`);
    lines.push('');
    lines.push(`**检查方法：** ${item.method}`);
    lines.push('');
    lines.push(`**证据/位置：** ${item.evidence}`);
    lines.push('');
  }
}
lines.push('## 验收记录');
lines.push('');
lines.push('| 项 | 是/否 | 检查人 | 日期 | 备注/证据 |');
lines.push('| --- | --- | --- | --- | --- |');
for (const group of rubric.groups) {
  for (const item of group.items) {
    lines.push(`| ${item.id} |  |  |  |  |`);
  }
}
lines.push('');
lines.push('> 本 rubric 由 AI 代理依据工业设计评审与前端验收惯例起草；未声称由具名人类专家撰写或签署。验收人可按同一条件独立复核。');
lines.push('');
fs.writeFileSync(path.join(root, 'rubric', 'acceptance.md'), `${lines.join('\n')}\n`, 'utf8');
console.log('wrote rubric/acceptance.md');
