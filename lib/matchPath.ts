/**
 * 路径模板匹配。
 *
 * 模板里的 {name} 匹配单个路径段，不跨斜杠；
 * 静态部分按字面量比较并转义正则元字符；捕获到的参数解码一次。
 */

/** 编译后的路径模板。 */
export interface CompiledPath {
  /** 模板原文。 */
  template: string;
  /** 生成的正则源码，便于比对与排查。 */
  source: string;
  /** 生成的正则。 */
  regex: RegExp;
  /** 参数名，按出现顺序。 */
  keys: string[];
}

/** 模板里的参数记号。 */
const PARAM_PATTERN = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

/** 转义正则元字符。 */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const CACHE = new Map<string, CompiledPath>();

/** 把路径模板编译成正则与参数名列表。 */
export function compilePath(template: string): CompiledPath {
  const cached = CACHE.get(template);
  if (cached) return cached;

  const keys: string[] = [];
  let source = '^';
  let cursor = 0;
  PARAM_PATTERN.lastIndex = 0;
  let m = PARAM_PATTERN.exec(template);
  while (m !== null) {
    source += escapeRegExp(template.slice(cursor, m.index));
    keys.push(m[1]);
    source += '([^/]+)';
    cursor = m.index + m[0].length;
    m = PARAM_PATTERN.exec(template);
  }
  source += escapeRegExp(template.slice(cursor));
  source += '$';

  const compiled: CompiledPath = { template, source, regex: new RegExp(source), keys };
  CACHE.set(template, compiled);
  return compiled;
}

/** 解码一次；非法百分号转义时保留原值。 */
function decodeOnce(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 去掉查询串与片段，只留路径部分。 */
export function stripQuery(path: string): string {
  const q = path.indexOf('?');
  const h = path.indexOf('#');
  const cut = q === -1 ? h : h === -1 ? q : Math.min(q, h);
  return cut === -1 ? path : path.slice(0, cut);
}

/**
 * 用模板匹配路径。命中返回参数表（值已解码一次），不命中返回 null。
 */
export function matchPath(template: string, path: string): Record<string, string> | null {
  const compiled = compilePath(template);
  const hit = compiled.regex.exec(stripQuery(path));
  if (!hit) return null;
  const params: Record<string, string> = {};
  compiled.keys.forEach((key, index) => {
    params[key] = decodeOnce(hit[index + 1] ?? '');
  });
  return params;
}
