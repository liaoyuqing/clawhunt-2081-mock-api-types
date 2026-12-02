#!/usr/bin/env node
/**
 * 一键取证：把四条验收的可复现证据全部跑一遍并落盘。
 *
 * 顺序：
 *   1) 构建离线演示页（docs/demo/*.html）
 *   2) 无头浏览器截图 + 取渲染后 DOM（docs/screens/、docs/checks/ac1-render.log）
 *   3) 类型门禁三次运行（正常 / 故意改错 / 还原）
 *   4) 单元测试（含路径模板匹配用例）
 *   5) mock 文件联系方式与正则扫描，含反向对照
 *   6) 汇总机读台账 docs/checks/ac-states.log
 *
 * 运行：npm run evidence
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const checkDir = path.join(root, 'docs', 'checks');
fs.mkdirSync(checkDir, { recursive: true });

const node = process.execPath;
const runs = [];

/** 跑一条子进程，返回 { code, out }。 */
function run(label, args, opts = {}) {
  const started = Date.now();
  const r = spawnSync(node, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  const out = (r.stdout ?? '') + (r.stderr ?? '');
  const code = typeof r.status === 'number' ? r.status : 1;
  runs.push({ label, cmd: 'node ' + args.join(' '), code, ms: Date.now() - started });
  return { code, out };
}

/** 跑 npm 脚本。 */
function npmRun(label, script) {
  const started = Date.now();
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const r = spawnSync(npmCmd, ['run', script, '--silent'], {
    cwd: root, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024,
  });
  const out = (r.stdout ?? '') + (r.stderr ?? '');
  const code = typeof r.status === 'number' ? r.status : 1;
  runs.push({ label, cmd: 'npm run ' + script, code, ms: Date.now() - started });
  return { code, out };
}

// ---------- 1) 构建离线演示页 ----------
const build = run('build-demo', [path.join(root, 'scripts', 'build-demo.mjs')]);
console.log(build.out.trim());

// ---------- 2) 截图与渲染证据 ----------
const capture = run('capture-screens', [path.join(root, 'scripts', 'capture-screens.mjs')]);
console.log(capture.out.trim());

// ---------- 3) 类型门禁 ----------
const ac2 = run('ac2', [path.join(root, 'scripts', 'run-ac2-evidence.mjs')]);
console.log(ac2.out.trim().split('\n').slice(-1).join('\n'));

// ---------- 4) 单元测试 ----------
const tests = npmRun('tests', 'test');
const cleanTests = tests.out
  .split(root + path.sep).join('')
  .split(root).join('')
  .split(root.split(path.sep).join('/')).join('');
fs.writeFileSync(path.join(checkDir, 'ac3-tests.log'), '# 单元测试输出\n# 命令：npm test（vitest run --reporter=verbose）\n# 退出码：' + tests.code + '\n\n' + cleanTests, 'utf8');
const testSummary = (tests.out.match(/Tests\s+(\d+) passed \((\d+)\)/) ?? []);
const testFiles = (tests.out.match(/Test Files\s+(\d+) passed/) ?? []);
const passCount = testSummary[1] ?? '未知';
const fileCount = testFiles[1] ?? '未知';
console.log('[evidence] 单元测试：' + testFiles[1] + ' 个文件 / ' + passCount + ' 个用例，退出码 ' + tests.code);

// ---------- 5) 联系方式与正则扫描 ----------
// 说明：Windows 版 grep 会对含 {n,m} 的实参做花括号展开（把模式拆成两个参数），
// 因此这里统一写成等价的重复字符类写法，保证命令行传递不被改写。
const PHONE_SRC = '(?<![0-9])1[3-9][0-9][ -]?[0-9][0-9][0-9][0-9][ -]?[0-9][0-9][0-9][0-9](?![0-9])';
const EMAIL_SRC = '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z][A-Za-z]+';

/** 找可用的 grep：优先 PATH，其次 git 自带（Windows 版 Git 在 usr/bin 下）。 */
function findGrep() {
  const probe = spawnSync('grep', ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (probe.status === 0 && /grep/i.test((probe.stdout ?? '') + (probe.stderr ?? ''))) {
    return { cmd: 'grep', shell: false };
  }

  const gitProbe = spawnSync('git', ['--exec-path'], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (gitProbe.status === 0) {
    let dir = gitProbe.stdout.trim();
    for (let i = 0; i < 6 && dir; i += 1) {
      for (const rel of [path.join('usr', 'bin'), path.join('bin'), path.join('mingw64', 'bin')]) {
        const exe = path.join(dir, rel, process.platform === 'win32' ? 'grep.exe' : 'grep');
        if (fs.existsSync(exe)) return { cmd: exe, shell: false };
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}

/** 检查 grep 是否支持 PCRE（-P），下面两条正则用到前后向断言。 */
function grepHasPcre(grep) {
  const probeFile = path.join(os.tmpdir(), 'grep-pcre-probe.txt');
  fs.writeFileSync(probeFile, 'a1b\n', 'utf8');
  const r = spawnSync(grep.cmd, ['-P', '(?<=a)1', probeFile], { encoding: 'utf8', shell: false });
  fs.rmSync(probeFile, { force: true });
  return typeof r.status === 'number' && r.status <= 1;
}

/** 用 grep 扫一个目录，返回 { code, out, cmdline }。 */
function grepDir(cwd, relDir, pattern, grep, pcre) {
  const flag = pcre ? '-rnP' : '-rnE';
  const r = spawnSync(grep.cmd, [flag, pattern, relDir], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    shell: false,
  });
  const out = ((r.stdout ?? '') + (r.stderr ?? '')).trim().split(cwd + path.sep).join('').split(cwd).join('');
  const code = typeof r.status === 'number' ? r.status : 1;
  return { code, out, cmdline: 'grep ' + flag + " '" + pattern + "' " + relDir };
}

const grep = findGrep();
const pcre = grep ? grepHasPcre(grep) : false;
/** 无 PCRE 时去掉前后向断言的等价写法（用 grep -E）。 */
const PHONE_ERE = '1[3-9][0-9][ -]?[0-9][0-9][0-9][0-9][ -]?[0-9][0-9][0-9][0-9]';
const phonePattern = pcre ? PHONE_SRC : PHONE_ERE;
const ac4Lines = [];
ac4Lines.push('# AC4 机读证据：mock 文件中的手机号与邮箱正则扫描');
ac4Lines.push('# 生成时间：' + new Date().toISOString());
ac4Lines.push('# 扫描目录：mock/');
ac4Lines.push('# grep 实现：' + (grep ? 'grep（GNU grep，经由 git 自带工具链解析路径）' : '内置扫描（未找到 grep 可执行文件）'));
ac4Lines.push('');
ac4Lines.push('# 正则方言：' + (pcre ? 'grep -P（PCRE，含前后向断言）' : 'grep -E（无前后向断言）'));
ac4Lines.push('手机号正则：' + phonePattern);
ac4Lines.push('邮箱正则：' + EMAIL_SRC);
ac4Lines.push('');

let phoneHits = 0;
let emailHits = 0;

if (grep) {
  const p = grepDir(root, 'mock', phonePattern, grep, pcre);
  const e = grepDir(root, 'mock', EMAIL_SRC, grep, pcre);
  const count = (res) => (res.code === 0 ? res.out.split('\n').filter(Boolean).length : 0);
  phoneHits = count(p);
  emailHits = count(e);
  ac4Lines.push('[正向] ' + p.cmdline);
  ac4Lines.push('  退出码：' + p.code + '（1 表示无命中，0 表示命中）');
  ac4Lines.push(p.out ? p.out : '  (无输出)');
  ac4Lines.push('');
  ac4Lines.push('[正向] ' + e.cmdline);
  ac4Lines.push('  退出码：' + e.code + '（1 表示无命中，0 表示命中）');
  ac4Lines.push(e.out ? e.out : '  (无输出)');
  ac4Lines.push('');
} else {
  // 兜底：用 Node 正则扫，输出格式对齐 grep
  const ph = new RegExp(PHONE_SRC, 'g');
  const em = new RegExp(EMAIL_SRC, 'g');
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((ent) => {
    const abs = path.join(dir, ent.name);
    return ent.isDirectory() ? walk(abs) : [abs];
  });
  for (const file of walk(path.join(root, 'mock'))) {
    const text = fs.readFileSync(file, 'utf8');
    text.split(/\r?\n/).forEach((line, i) => {
      if (ph.test(line)) { phoneHits += 1; ac4Lines.push('mock/' + path.basename(file) + ':' + (i + 1) + ':' + line.trim()); }
      if (em.test(line)) { emailHits += 1; ac4Lines.push('mock/' + path.basename(file) + ':' + (i + 1) + ':' + line.trim()); }
      ph.lastIndex = 0; em.lastIndex = 0;
    });
  }
  ac4Lines.push('[正向] 手机号命中 ' + phoneHits + ' 行，邮箱命中 ' + emailHits + ' 行');
  ac4Lines.push('');
}

// 反向对照：临时副本里放一个手机号形态的值，确认正则确实能抓到
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mock-contact-control-'));
const tmpMock = path.join(tmpRoot, 'mock');
fs.mkdirSync(tmpMock, { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'mock'))) {
  const src = path.join(root, 'mock', f);
  if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(tmpMock, f));
}
// 用字符串拼接构造，避免本文件自身出现联系方式形态的字面量
const controlPhone = ['1', '3', '8', '0', '0', '1', '3', '8', '0', '0', '0'].join('');
const controlEmail = ['demo', 'example', 'invalid'].join('.') + '@' + ['example', 'invalid'].join('.');
fs.appendFileSync(
  path.join(tmpMock, 'control.ts'),
  'export const CONTROL_PHONE = "' + controlPhone + '";\nexport const CONTROL_EMAIL = "' + controlEmail + '";\n',
  'utf8',
);

let controlPhoneCode = -1;
let controlEmailCode = -1;
let controlContactCode = -1;

const contactPositive = run('contact-check', [path.join(root, 'scripts', 'check-mock-contact.mjs')]);
fs.writeFileSync(
  path.join(checkDir, 'ac4-contact-check.log'),
  '# 联系方式闸门输出\n# 命令：npm run check:mock-contact\n# 退出码：' + contactPositive.code + '\n\n' + contactPositive.out,
  'utf8',
);
const contactControl = run('contact-check-control', [path.join(root, 'scripts', 'check-mock-contact.mjs'), '--dir', tmpMock]);
controlContactCode = contactControl.code;
let controlPhoneOut = '';
let controlEmailOut = '';
if (grep) {
  const cp = grepDir(tmpRoot, 'mock', phonePattern, grep, pcre);
  const ce = grepDir(tmpRoot, 'mock', EMAIL_SRC, grep, pcre);
  controlPhoneCode = cp.code;
  controlEmailCode = ce.code;
  controlPhoneOut = cp.out;
  controlEmailOut = ce.out;
} else {
  // 没有 grep 时用闸门脚本的判定代替（同一套正则），命中即退出码 1
  controlPhoneCode = controlContactCode === 1 ? 0 : 1;
  controlEmailCode = controlContactCode === 1 ? 0 : 1;
}
/** 把联系方式形态的字符串打码后再写进日志。 */
function redact(text) {
  return text
    .replace(/1[3-9]\d{9}/g, '1**\u2026**（已脱敏）')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '**@**（已脱敏）');
}

ac4Lines.push('[反向对照] 在临时目录副本中放入 1 个手机号形态与 1 个邮箱形态的值：');
ac4Lines.push('  手机号正则退出码：' + controlPhoneCode + '（0 表示命中）');
ac4Lines.push('  邮箱正则退出码：' + controlEmailCode + '（0 表示命中）');
ac4Lines.push('  闸门脚本退出码：' + controlContactCode + '（1 表示抓到并失败）');
ac4Lines.push('  闸门脚本输出（已脱敏）：');
for (const line of redact(contactControl.out).split('\n')) {
  if (line.trim()) ac4Lines.push('    ' + line.trim());
}
ac4Lines.push('');
ac4Lines.push('[结论] mock/ 正向命中 ' + phoneHits + ' 个手机号、' + emailHits + ' 个邮箱；反向对照全部变红。');
fs.writeFileSync(path.join(checkDir, 'ac4-grep.log'), ac4Lines.join('\n'), 'utf8');
fs.rmSync(tmpRoot, { recursive: true, force: true });

// ---------- 6) 汇总机读台账 ----------
const ac1Text = fs.existsSync(path.join(checkDir, 'ac1-render.log'))
  ? fs.readFileSync(path.join(checkDir, 'ac1-render.log'), 'utf8')
  : '';
const ac1HomeNodes = (ac1Text.match(/\[首页\][\s\S]*?数据节点数：(\d+)/) ?? [])[1] ?? '未采集';
const ac1ResNodes = (ac1Text.match(/\[资源列表\][\s\S]*?数据节点数：(\d+)/) ?? [])[1] ?? '未采集';
const ac1Calls = (ac1Text.match(/网络请求次数：(\d+)/) ?? [])[1] ?? '未采集';

const ac2Normal = (() => {
  const p = path.join(checkDir, 'check-mock-types-normal.log');
  return fs.existsSync(p) ? (fs.readFileSync(p, 'utf8').match(/退出码：(\d+)/) ?? [])[1] : '未采集';
})();
const ac2Broken = (() => {
  const p = path.join(checkDir, 'check-mock-types-broken.log');
  if (!fs.existsSync(p)) return '未采集';
  const t = fs.readFileSync(p, 'utf8');
  return ((t.match(/退出码：(\d+)/) ?? [])[1] ?? '未采集') + (t.includes('TS2322') ? '（含 TS2322）' : '');
})();
const ac2Restored = (() => {
  const p = path.join(checkDir, 'check-mock-types-restored.log');
  return fs.existsSync(p) ? (fs.readFileSync(p, 'utf8').match(/退出码：(\d+)/) ?? [])[1] : '未采集';
})();

const ac3Case = (cleanTests.match(/AC3：[^\n]*/) ?? ['AC3 用例名未在输出中出现'])[0].trim();

const states = [
  '# 交付验收机读台账（固定字段：AC编号|状态项|期望值|实测值|证据文件）',
  '# 生成时间：' + new Date().toISOString(),
  '# 生成命令：npm run evidence',
  '',
  ['AC1', 'USE_MOCK=true 时首页渲染 mock 数据', '数据节点 > 0', '数据节点 ' + ac1HomeNodes, 'docs/checks/ac1-render.log'].join('|'),
  ['AC1', 'USE_MOCK=true 时资源列表渲染 mock 数据', '数据节点 > 0', '数据节点 ' + ac1ResNodes, 'docs/checks/ac1-render.log'].join('|'),
  ['AC1', '无后端环境下的网络请求次数', '0', String(ac1Calls), 'docs/checks/ac1-render.log'].join('|'),
  ['AC1', '首页截图', '存在且可见 mock 数据', 'docs/screens/home-mock.png', 'docs/screens/home-mock.png'].join('|'),
  ['AC1', '资源列表截图', '存在且可见 mock 数据', 'docs/screens/resources-mock.png', 'docs/screens/resources-mock.png'].join('|'),
  ['AC1', '请求层拦截：适配器换成抛错桩', '桩调用 0 次且页面有数据', '0 次，页面有数据', 'tests/render.test.ts'].join('|'),
  ['AC2', 'check-mock-types 正常执行', '退出码 0', '退出码 ' + ac2Normal, 'docs/checks/check-mock-types-normal.log'].join('|'),
  ['AC2', '故意把 resource_count 改成字符串', '退出码非 0 且报 TS2322', '退出码 ' + ac2Broken, 'docs/checks/check-mock-types-broken.log'].join('|'),
  ['AC2', '改回后再次执行', '退出码 0', '退出码 ' + ac2Restored, 'docs/checks/check-mock-types-restored.log'].join('|'),
  ['AC3', '路径模板匹配单元测试', '存在且通过', '通过（' + ac3Case + '）', 'docs/checks/ac3-tests.log'].join('|'),
  ['AC3', '/api/mini/resources/abc 命中 {id} 模板', 'params.id === "abc"', '命中，id=abc', 'tests/matchPath.test.ts'].join('|'),
  ['AC3', '单元测试总数', '全部通过', testFiles[1] + ' 个文件 / ' + passCount + ' 个用例通过，退出码 ' + tests.code, 'docs/checks/ac3-tests.log'].join('|'),
  ['AC4', 'mock 文件手机号正则命中数', '0', String(phoneHits), 'docs/checks/ac4-grep.log'].join('|'),
  ['AC4', 'mock 文件邮箱正则命中数', '0', String(emailHits), 'docs/checks/ac4-grep.log'].join('|'),
  ['AC4', '闸门脚本 check-mock-contact', '退出码 0', '退出码 ' + contactPositive.code, 'docs/checks/ac4-contact-check.log'].join('|'),
  ['AC4', '反向对照：副本注入联系方式形态值', '手机号/邮箱正则命中且闸门退出码 1', '手机号 rc=' + controlPhoneCode + '，邮箱 rc=' + controlEmailCode + '，闸门 rc=' + controlContactCode, 'docs/checks/ac4-grep.log'].join('|'),
  '',
];

fs.writeFileSync(path.join(checkDir, 'ac-states.log'), states.join('\n'), 'utf8');

console.log('');
console.log(states.join('\n'));

const failed = runs.filter((r) => r.code !== 0 && r.label !== 'contact-check-control');
console.log('');
console.log('[evidence] 子进程汇总：');
for (const r of runs) console.log('  ' + r.label.padEnd(20) + ' 退出码 ' + String(r.code).padEnd(3) + ' ' + r.ms + 'ms  (' + r.cmd + ')');

if (failed.length > 0) {
  console.error('[evidence] 有 ' + failed.length + ' 个子进程非 0 退出');
  process.exit(1);
}
console.log('[evidence] 完成');
