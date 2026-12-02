/**
 * mock 分发：把「方法 + 路径」匹配到 mock 表条目并构造响应。
 *
 * 匹配规则：先精确路径，后路径模板；同一方法下模板按登记顺序命中。
 * 延迟可注入：测试环境把 delay 固定为 0，开发环境在配置区间内随机取值。
 */

import { MOCK_TABLE } from '../mock/index.ts';
import type { MockCase, MockCaseKind, MockRoute } from '../types/api/mock.ts';
import type { HttpMethod } from '../types/api/common.ts';
import { matchPath, stripQuery } from './matchPath.ts';

/** 分发结果。 */
export interface MockDispatchResult {
  matched: boolean;
  status: number;
  data?: unknown;
  error?: MockCase['error'];
  /** 命中的路径模板。 */
  template: string | null;
  /** 捕获到的路径参数。 */
  params: Record<string, string>;
  /** 本次实际使用的延迟毫秒数。 */
  delay_ms: number;
}

/** 延迟来源。 */
export type DelaySource = () => number;

/** 路由表（测试可注入替身表）。 */
export type MockTable = readonly MockRoute[];

/** 未命中时的空结果。 */
function miss(template: string | null, params: Record<string, string>): MockDispatchResult {
  return { matched: false, status: 0, template, params, delay_ms: 0 };
}

/**
 * 在表里找匹配的路由：先找与去查询串后的路径完全相等的 path，再找带模板变量的路由。
 */
export function findRoute(
  method: HttpMethod,
  path: string,
  table: MockTable = MOCK_TABLE,
): { route: MockRoute; params: Record<string, string> } | null {
  const bare = stripQuery(path);
  const candidates = table.filter((route) => route.method === method);
  for (const route of candidates) {
    if (route.path === bare) return { route, params: {} };
  }
  for (const route of candidates) {
    if (!route.path.includes('{')) continue;
    const params = matchPath(route.path, bare);
    if (params) return { route, params };
  }
  return null;
}

/**
 * 分发一次请求。
 *
 * @param method 请求方法
 * @param path 请求路径（可带查询串）
 * @param options.branch 选用哪个分支，默认 normal
 * @param options.delay 延迟来源，默认在区间内随机
 * @param options.table 路由表，默认 MOCK_TABLE
 */
export function dispatchMock(
  method: HttpMethod,
  path: string,
  options: {
    branch?: MockCaseKind;
    delay?: DelaySource;
    table?: MockTable;
    minDelayMs?: number;
    maxDelayMs?: number;
  } = {},
): MockDispatchResult {
  const table = options.table ?? MOCK_TABLE;
  const found = findRoute(method, path, table);
  if (!found) return miss(null, {});

  const { route, params } = found;
  const branch: MockCaseKind = options.branch ?? 'normal';
  const chosen = route.cases[branch] ?? route.cases.normal;
  if (!chosen) return miss(route.path, params);

  const min = options.minDelayMs ?? 200;
  const max = options.maxDelayMs ?? 600;
  const delay = options.delay
    ? options.delay()
    : chosen.delay_ms ?? min + Math.floor(Math.random() * (max - min + 1));

  return {
    matched: true,
    status: chosen.status,
    data: chosen.data,
    error: chosen.error,
    template: route.path,
    params,
    delay_ms: delay,
  };
}
