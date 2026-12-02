#!/usr/bin/env node
/**
 * AC2 证据生成器：正常通过 + 故意改错字段类型报错，两次输出各存一份日志。
 *
 * 步骤：
 *   1) 备份 mock/resource.ts
 *   2) 正常跑一次 check:mock-types，记录退出码与输出
 *   3) 把 resource_count 从数字改成字符串
 *   4) 再跑一次，记录退出码与输出（应为非 0 且含 TS2322）
 *   5) 还原 mock/resource.ts，再跑一次确认恢复通过
 *
 * 输出写到 docs/checks/ 下三份日志。
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const target = path.join(root, 'mock', 'resource.ts');
const outDir = path.join(root, 'docs', 'checks');
fs.mkdirSync(outDir, { recursive: true });

const backup = fs.readFileSync(target, 'utf8');

function run(label) {
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'check-mock-types.mjs')], {
    cwd: root,
    encoding: 'utf8',
    env: process.env,
  });
  const exit = typeof r.status === 'number' ? r.status : 1;
  const text = (r.stdout ?? '') + (r.stderr ?? '');
  console.log('=== ' + label + ' === exit=' + exit);
  console.log(text);
  return { label, startedAt, exit, text };
}

try {
  const normal = run('正常：全部 mock 符合类型定义');
  fs.writeFileSync(
    path.join(outDir, 'check-mock-types-normal.log'),
    '# check-mock-types 正常输出\n# 时间：' + normal.startedAt + '\n# 命令：npm run check:mock-types\n# 退出码：' + normal.exit + '\n\n' + normal.text,
    'utf8',
  );

  // 故意把 resource_count 从数字改成字符串
  const broken = backup.replace('resource_count: 12,', 'resource_count: "12",');
  if (broken === backup) throw new Error('未找到替换锚点 resource_count: 12');
  fs.writeFileSync(target, broken, 'utf8');

  const bad = run('异常：故意把 resource_count 改成字符串');
  fs.writeFileSync(
    path.join(outDir, 'check-mock-types-broken.log'),
    '# check-mock-types 故意改错字段类型后的输出\n# 时间：' + bad.startedAt + '\n# 命令：npm run check:mock-types\n# 改动：mock/resource.ts 中 resource_count: 12 -> "12"\n# 退出码：' + bad.exit + '\n\n' + bad.text,
    'utf8',
  );

  fs.writeFileSync(target, backup, 'utf8');

  const restored = run('恢复：还原后再次通过');
  fs.writeFileSync(
    path.join(outDir, 'check-mock-types-restored.log'),
    '# check-mock-types 还原后再次运行\n# 时间：' + restored.startedAt + '\n# 命令：npm run check:mock-types\n# 退出码：' + restored.exit + '\n\n' + restored.text,
    'utf8',
  );

  if (normal.exit !== 0) throw new Error('正常用例退出码应为 0，实际 ' + normal.exit);
  if (bad.exit === 0) throw new Error('改错后退出码应非 0，实际 0');
  if (!/TS2322/.test(bad.text)) throw new Error('改错后输出应含 TS2322');
  if (restored.exit !== 0) throw new Error('还原后退出码应为 0，实际 ' + restored.exit);

  console.log('[run-ac2-evidence] 完成：normal=' + normal.exit + ' broken=' + bad.exit + ' restored=' + restored.exit);
} finally {
  fs.writeFileSync(target, backup, 'utf8');
}
