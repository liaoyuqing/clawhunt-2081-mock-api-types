#!/usr/bin/env node
/**
 * 离线演示页截图取证。
 *
 * 对 docs/demo/*.html 各跑一次无头浏览器：
 *   1) --dump-dom 取渲染后的 DOM，从指标条里读出实测值（数据来源 / HTTP 状态 / 数据节点 / 网络请求次数）；
 *   2) --screenshot 截图存到 docs/screens/；
 *   3) 把实测值写进 docs/checks/ac1-render.log，同时把 DOM 快照存到 docs/checks/dom-*.html。
 *
 * 浏览器通过 --chrome 指定，或由 CHROME_PATH 提供；未找到时退回常见安装位置。
 * 运行：npm run demo:screens
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const docDir = path.join(root, 'docs', 'demo');
const shotDir = path.join(root, 'docs', 'screens');
const checkDir = path.join(root, 'docs', 'checks');

const CANDIDATES = [
  process.env.CHROME_PATH,
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const PAGES = [
  { key: 'home', file: 'home.html', shot: 'home-mock.png', title: '首页', width: 900, height: 620 },
  { key: 'resources', file: 'resources.html', shot: 'resources-mock.png', title: '资源列表', width: 900, height: 860 },
];

function findChrome() {
  for (const c of CANDIDATES) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

const chrome = findChrome();
if (!chrome) {
  console.error('[capture] 未找到浏览器：请用 --chrome <路径> 或设置 CHROME_PATH');
  process.exit(2);
}
console.log('[capture] 浏览器：' + chrome);

fs.mkdirSync(shotDir, { recursive: true });
fs.mkdirSync(checkDir, { recursive: true });

/** 解析指标条里的实测值。 */
function parseMetrics(html) {
  const out = {};
  const re = /data-label="([^"]+)"[^>]*>[^<]*<span class="metrics-label">[^<]*<\/span><span class="metrics-value">([^<]*)<\/span>/g;
  let m = re.exec(html);
  while (m) {
    out[m[1]] = m[2];
    m = re.exec(html);
  }
  return out;
}

const lines = [];
lines.push('# AC1 机读证据：无后端条件下渲染 mock 数据');
lines.push('# 生成时间：' + new Date().toISOString());
lines.push('# 采集方式：无头浏览器打开 docs/demo/*.html（本地文件，无服务、无网络），--dump-dom 取渲染后 DOM');
lines.push('');

let failed = 0;

for (const page of PAGES) {
  const abs = path.join(docDir, page.file);
  const url = pathToFileURL(abs).href;
  console.log('[capture] ' + page.title + ' -> ' + page.shot);

  const dumped = spawnSync(
    chrome,
    ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=8000', '--dump-dom', url],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  const dom = dumped.stdout ?? '';
  const metrics = parseMetrics(dom);

  const shotAbs = path.join(shotDir, page.shot);
  spawnSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=' + page.width + ',' + page.height,
      '--virtual-time-budget=8000',
      '--screenshot=' + shotAbs,
      url,
    ],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );

  fs.writeFileSync(path.join(checkDir, 'dom-' + page.key + '.html'), dom, 'utf8');

  const nodes = Number(metrics['数据节点'] ?? '0');
  const calls = Number(metrics['网络请求次数'] ?? '-1');
  const source = metrics['数据来源'] ?? '(无)';
  const status = metrics['HTTP 状态'] ?? '(无)';
  const shotOk = fs.existsSync(shotAbs);
  const shotBytes = shotOk ? fs.statSync(shotAbs).size : 0;

  lines.push('[' + page.title + ']');
  lines.push('  页面文件：docs/demo/' + page.file);
  lines.push('  数据来源：' + source + '（期望 mock）');
  lines.push('  HTTP 状态：' + status + '（期望 200）');
  lines.push('  数据节点数：' + nodes + '（期望 > 0）');
  lines.push('  网络请求次数：' + calls + '（期望 0）');
  lines.push('  截图：docs/screens/' + page.shot + '（' + shotBytes + ' 字节，存在=' + shotOk + '）');
  lines.push('  DOM 快照：docs/checks/dom-' + page.key + '.html');

  if (!(source === 'mock' && status === '200' && nodes > 0 && calls === 0 && shotOk)) {
    failed += 1;
    lines.push('  判定：不通过');
  } else {
    lines.push('  判定：通过');
  }
  lines.push('');
}

fs.writeFileSync(path.join(checkDir, 'ac1-render.log'), lines.join('\n'), 'utf8');
console.log(lines.join('\n'));

if (failed > 0) {
  console.error('[capture] ' + failed + ' 个页面未达预期');
  process.exit(1);
}
console.log('[capture] 完成：2 个页面均通过');
