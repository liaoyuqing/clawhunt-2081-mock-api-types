#!/usr/bin/env node
/**
 * 构建离线演示页。
 *
 * 把 demo/entry-home.ts 与 demo/entry-resources.ts 各自打包成单文件 IIFE，
 * 再与样式一起内联进 docs/demo/*.html。
 * 产物完全自包含：不启动服务、不访问网络，双击即可打开（浏览器要求允许本地文件）。
 *
 * 运行：npm run build:demo
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'dist-demo');
const docDir = path.join(root, 'docs', 'demo');

/** 一次打包：返回打包出的 js 文本与 css 文本。 */
async function bundle(entry, globalName) {
  const target = path.join(root, entry);
  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    build: {
      outDir,
      emptyOutDir: false,
      write: true,
      minify: false,
      cssCodeSplit: false,
      lib: {
        entry: target,
        formats: ['iife'],
        name: globalName,
        fileName: () => globalName + '.js',
      },
    },
  });

  const jsPath = path.join(outDir, globalName + '.js');
  const js = fs.readFileSync(jsPath, 'utf8');

  let css = '';
  for (const name of fs.readdirSync(outDir)) {
    if (name.endsWith('.css')) css += fs.readFileSync(path.join(outDir, name), 'utf8');
  }
  return { js, css };
}

/** 生成自包含 HTML。 */
function page(title, js, css) {
  return [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    '<title>' + title + '</title>',
    '<style>' + css + '</style>',
    '<style>',
    '.metrics-bar { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 4px 0 18px; padding: 10px 14px;',
    '  border-radius: 8px; background: #0d1117; color: #e6edf3; font-size: 13px; }',
    '.metrics-cell { display: inline-flex; gap: 4px; }',
    '.metrics-label { color: #8b949e; }',
    '.metrics-value { font-weight: 700; }',
    '</style>',
    '</head>',
    '<body>',
    '<div id="app"></div>',
    '<script>' + js + '</script>',
    '</body>',
    '</html>',
  ].join('\n');
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(docDir, { recursive: true });

const home = await bundle('demo/entry-home.ts', 'demoHome');
fs.writeFileSync(path.join(docDir, 'home.html'), page('会员空间 · 首页（离线 mock 演示）', home.js, home.css), 'utf8');

const resources = await bundle('demo/entry-resources.ts', 'demoResources');
fs.writeFileSync(path.join(docDir, 'resources.html'), page('会员空间 · 资源列表（离线 mock 演示）', resources.js, resources.css), 'utf8');

const homeSize = fs.statSync(path.join(docDir, 'home.html')).size;
const resSize = fs.statSync(path.join(docDir, 'resources.html')).size;
console.log('[build-demo] docs/demo/home.html ' + homeSize + ' 字节');
console.log('[build-demo] docs/demo/resources.html ' + resSize + ' 字节');
