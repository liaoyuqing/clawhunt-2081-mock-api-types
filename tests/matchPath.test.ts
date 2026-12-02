import { describe, expect, it } from 'vitest';
import { compilePath, matchPath, stripQuery } from '../lib/matchPath.ts';

describe('matchPath 路径模板匹配', () => {
  // 参数化：命中 3 组 + 不命中 5 组，覆盖 AC3 的核心场景
  const hits: Array<{ path: string; template: string; expected: Record<string, string> }> = [
    { path: '/api/mini/resources/abc', template: '/api/mini/resources/{id}', expected: { id: 'abc' } },
    { path: '/api/mini/resources/12345', template: '/api/mini/resources/{id}', expected: { id: '12345' } },
    { path: '/api/mini/resources/res-0001', template: '/api/mini/resources/{id}', expected: { id: 'res-0001' } },
  ];

  it.each(hits)('命中：$path 用 $template 取出参数', ({ path, template, expected }) => {
    expect(matchPath(template, path)).toEqual(expected);
  });

  // AC3 指定断言：/api/mini/resources/abc 必须命中 {id} 模板，且 params.id === 'abc'
  it('AC3：/api/mini/resources/abc 命中 {id} 模板，且 id 精确等于 abc', () => {
    const params = matchPath('/api/mini/resources/{id}', '/api/mini/resources/abc');
    expect(params).not.toBeNull();
    expect(params?.id).toBe('abc');
  });

  const misses: Array<{ path: string; template: string; reason: string }> = [
    { path: '/api/mini/resources', template: '/api/mini/resources/{id}', reason: '缺少参数段' },
    { path: '/api/mini/resources/', template: '/api/mini/resources/{id}', reason: '参数段为空' },
    { path: '/api/mini/resources/a/b', template: '/api/mini/resources/{id}', reason: '参数不吃斜杠' },
    { path: '/api/mini/resources/abc/extra', template: '/api/mini/resources/{id}', reason: '多一段' },
    { path: '/api/mini/home', template: '/api/mini/resources/{id}', reason: '静态段不同' },
  ];

  it.each(misses)('不命中：$path（$reason）', ({ path, template }) => {
    expect(matchPath(template, path)).toBeNull();
  });

  it('带查询串命中，且参数值不被查询串污染', () => {
    const params = matchPath('/api/mini/resources/{id}', '/api/mini/resources/abc?page=1&page_size=10');
    expect(params).toEqual({ id: 'abc' });
  });

  it('stripQuery 同时剥离 query 与片段', () => {
    expect(stripQuery('/a/b?x=1#frag')).toBe('/a/b');
    expect(stripQuery('/a/b#frag')).toBe('/a/b');
    expect(stripQuery('/a/b')).toBe('/a/b');
  });

  it('模板内的正则元字符被转义，不当作通配', () => {
    const params = matchPath('/api/mini/v1.0/resources/{id}', '/api/mini/v1.0/resources/abc');
    expect(params).toEqual({ id: 'abc' });
    // 点号是字面量：v1x0 不应命中
    expect(matchPath('/api/mini/v1.0/resources/{id}', '/api/mini/v1x0/resources/abc')).toBeNull();
  });

  it('同一模板两次编译得到的正则源码一致（缓存不改变语义）', () => {
    const a = compilePath('/api/mini/resources/{id}');
    const b = compilePath('/api/mini/resources/{id}');
    expect(a.source).toBe(b.source);
    expect(a.keys).toEqual(['id']);
  });

  it('参数只解码一次：%2520 解出 %20，而不是空格', () => {
    const params = matchPath('/api/mini/resources/{id}', '/api/mini/resources/%2520');
    expect(params?.id).toBe('%20');
  });

  it('多参数模板按顺序取出多个值', () => {
    const params = matchPath('/api/mini/orgs/{org_id}/resources/{id}', '/api/mini/orgs/o-1/resources/r-2');
    expect(params).toEqual({ org_id: 'o-1', id: 'r-2' });
  });

  it('非法百分号转义时保留原值不崩溃', () => {
    const params = matchPath('/api/mini/resources/{id}', '/api/mini/resources/%E0%A4%A');
    expect(params).not.toBeNull();
    expect(typeof params?.id).toBe('string');
  });
});
