#!/usr/bin/env node
/**
 * mock 联系方式闸门。
 *
 * 递归扫描 mock/ 目录下所有文件，检查是否存在手机号、邮箱、微信号形态的联系方式。
 * 命中即退出码 1，并打印文件名、行号与命中的内容；无命中退出码 0。
 *
 * 运行：npm run check:mock-contact
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');

/** 扫描目录：默认 mock/，可用 --dir 指向别处（仅用于反向对照）。 */
const dirArgIndex = process.argv.indexOf('--dir');
const mockDir = dirArgIndex > -1 && process.argv[dirArgIndex + 1]
  ? path.resolve(process.argv[dirArgIndex + 1])
  : path.join(projectRoot, 'mock');

/** 手机号：1 开头 11 位数字，或带分隔符的 11 位数字。 */
const PHONE_RE = /(?<!\d)1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g;
/** 邮箱。 */
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** 微信号形态：wx / wechat 前缀加 6 位以上字母数字。 */
const WECHAT_RE = /(?:wx|wechat|vx)[_-]?[A-Za-z0-9]{6,}/gi;

const RULES = [
  { name: '手机号', re: PHONE_RE },
  { name: '邮箱', re: EMAIL_RE },
  { name: '微信号', re: WECHAT_RE },
];

/** 递归列出文件。 */
function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(abs));
    else if (entry.isFile()) out.push(abs);
  }
  return out;
}

if (!fs.existsSync(mockDir)) {
  console.error('[check-mock-contact] 找不到 mock 目录：' + mockDir);
  process.exit(1);
}

const files = walk(mockDir);
let hits = 0;
let scanned = 0;

for (const file of files) {
  const rel = path.relative(mockDir, file).split(path.sep).join('/');
  const label = 'mock/' + rel;
  const text = fs.readFileSync(file, 'utf8');
  scanned += 1;
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      let m = rule.re.exec(line);
      while (m !== null) {
        hits += 1;
        console.log('[命中] ' + label + ':' + (index + 1) + ' [' + rule.name + '] ' + m[0].trim());
        m = rule.re.exec(line);
      }
    }
  });
}

console.log('[check-mock-contact] 扫描文件数：' + scanned);
console.log('[check-mock-contact] 命中数：' + hits);

if (hits > 0) {
  console.log('[check-mock-contact] 结果：失败，退出码 1');
  process.exit(1);
}

console.log('[check-mock-contact] 结果：通过，退出码 0');
