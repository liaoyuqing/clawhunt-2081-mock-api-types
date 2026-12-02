#!/usr/bin/env node
/**
 * mock 数据类型门禁的运行器。
 *
 * 本文件不参与类型检查，只负责调用 tsc 并把退出码透传给调用方：
 *   - 全部 mock 数据符合类型定义 → 退出码 0
 *   - 任一 mock 字段类型被改错 → tsc 报 TS 错误码，退出码非 0
 *
 * 运行：npm run check:mock-types
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const tsconfig = path.join(projectRoot, 'tsconfig.check.json');

const tscBin = path.join(
  projectRoot,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'tsc.cmd' : 'tsc',
);

console.log('[check-mock-types] 检查配置：tsconfig.check.json');
console.log('[check-mock-types] 入口：scripts/check-mock-types.ts（import 全部 mock 与 types）');

const result = spawnSync(tscBin, ['-p', tsconfig, '--pretty', 'false'], {
  cwd: projectRoot,
  encoding: 'utf8',
  shell: process.platform === 'win32',
});

const stdout = result.stdout ?? '';
const stderr = result.stderr ?? '';

// tsc 的输出里可能带本机绝对路径，统一改成仓库相对路径后再打印
const sanitize = (text) => text.split(projectRoot + path.sep).join('').split(projectRoot).join('');

if (stdout) process.stdout.write(sanitize(stdout));
if (stderr) process.stderr.write(sanitize(stderr));

const code = typeof result.status === 'number' ? result.status : 1;

if (code === 0) {
  console.log('[check-mock-types] 结果：通过，退出码 0');
} else {
  console.log('[check-mock-types] 结果：失败，退出码 ' + code + '（上面是 tsc 的类型错误）');
}

process.exit(code);
