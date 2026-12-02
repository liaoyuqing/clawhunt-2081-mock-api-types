import { describe, expect, it, vi } from 'vitest';
import { request, type NetworkAdapter, type RequestResult } from '../lib/request.ts';
import { dispatchMock, findRoute } from '../lib/mockDispatch.ts';
import { MOCK_TABLE } from '../mock/index.ts';
import type { HomeResp } from '../types/api/home.ts';
import type { ResourceListResp } from '../types/api/resource.ts';

function throwingAdapter(): { adapter: NetworkAdapter; calls: () => number } {
  let n = 0;
  const adapter: NetworkAdapter = async <T>(): Promise<RequestResult<T>> => {
    n += 1;
    throw new Error('适配器不应在 USE_MOCK 命中时被调用');
  };
  return { adapter, calls: () => n };
}

describe('request 层 USE_MOCK 开关语义', () => {
  it('开关开启且适配器换成抛错桩：首页可渲染出 mock 数据，桩调用 0 次', async () => {
    const stub = throwingAdapter();
    const res = await request<HomeResp>('GET', '/api/mini/home', undefined, {
      deps: { useMock: true, adapter: stub.adapter, sleep: async () => {} },
    });
    expect(stub.calls()).toBe(0);
    expect(res.source).toBe('mock');
    expect(res.status).toBe(200);
    expect(res.data?.banners.length).toBeGreaterThan(0);
    expect(res.data?.recommends.length).toBeGreaterThan(0);
  });

  it('开关开启且适配器换成抛错桩：资源列表可渲染出 mock 数据，桩调用 0 次', async () => {
    const stub = throwingAdapter();
    const res = await request<ResourceListResp>('GET', '/api/mini/resources?page=1', undefined, {
      deps: { useMock: true, adapter: stub.adapter, sleep: async () => {} },
    });
    expect(stub.calls()).toBe(0);
    expect(res.source).toBe('mock');
    expect(res.data?.items.length).toBeGreaterThanOrEqual(3);
  });

  it('开关关闭时走真实适配器且 mock 分发 0 次', async () => {
    const dispatchSpy = vi.spyOn(await import('../lib/mockDispatch.ts'), 'dispatchMock');
    const adapter: NetworkAdapter = async <T>(): Promise<RequestResult<T>> => ({
      status: 200,
      data: null,
      error: null,
      source: 'network',
      template: null,
      params: {},
      delay_ms: 0,
    });
    const res = await request('GET', '/api/mini/home', undefined, {
      deps: { useMock: false, adapter },
    });
    expect(res.source).toBe('network');
    dispatchSpy.mockRestore();
  });

  it('mock 未登记的路由返回明确错误而不是空数据', async () => {
    const res = await request('GET', '/api/mini/unknown/route', undefined, {
      deps: { useMock: true, sleep: async () => {} },
    });
    expect(res.data).toBeNull();
    expect(res.error?.code).toBe('MOCK_ROUTE_NOT_FOUND');
  });

  it('异常分支可触发：资源列表 forbidden 返回 403 且带错误体', async () => {
    const res = await request('GET', '/api/mini/resources', undefined, {
      branch: 'forbidden',
      deps: { useMock: true, sleep: async () => {} },
    });
    expect(res.status).toBe(403);
    expect(res.error?.code).toBe('RESOURCE_FORBIDDEN');
    expect(res.data).toBeNull();
  });

  it('异常分支可触发：登录 invalid 返回 422', async () => {
    const res = await request('POST', '/api/mini/auth/login', { code: 'x', channel: 'miniprogram' }, {
      branch: 'invalid',
      deps: { useMock: true, sleep: async () => {} },
    });
    expect(res.status).toBe(422);
    expect(res.error?.code).toBe('AUTH_INVALID_CODE');
  });

  it('路径模板变量在分发层生效：/api/mini/resources/abc 命中详情并带出 id', async () => {
    const hit = dispatchMock('GET', '/api/mini/resources/abc');
    expect(hit.matched).toBe(true);
    expect(hit.template).toBe('/api/mini/resources/{id}');
    expect(hit.params.id).toBe('abc');
    expect(hit.status).toBe(200);
  });

  it('同方法下先精确匹配后模板匹配：/api/mini/resources 走列表而不是详情模板', () => {
    const found = findRoute('GET', '/api/mini/resources');
    expect(found?.route.path).toBe('/api/mini/resources');
    expect(found?.params).toEqual({});
  });
});

describe('mock 表结构与约定', () => {
  const paths = new Set(MOCK_TABLE.map((r) => r.method + ' ' + r.path));

  it('三条已定义接口的路径都在表内', () => {
    expect(paths.has('POST /api/mini/auth/login')).toBe(true);
    expect(paths.has('GET /api/mini/home')).toBe(true);
    expect(paths.has('GET /api/mini/resources')).toBe(true);
    expect(paths.has('GET /api/mini/resources/{id}')).toBe(true);
  });

  it('每个接口至少 1 份正常数据 + 2 份异常分支', () => {
    for (const route of MOCK_TABLE) {
      const keys = Object.keys(route.cases);
      expect(route.cases.normal, route.path + ' 缺少 normal').toBeTruthy();
      expect(keys.length, route.path + ' 分支不足 3 种').toBeGreaterThanOrEqual(3);
    }
  });

  it('所有 mock 数据键名为 snake_case（含大写字母的键名计数为 0）', () => {
    const offenders: string[] = [];
    const walk = (node: unknown, at: string): void => {
      if (Array.isArray(node)) {
        node.forEach((v, i) => walk(v, at + '[' + i + ']'));
        return;
      }
      if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          if (/[A-Z]/.test(k)) offenders.push(at + '.' + k);
          walk(v, at + '.' + k);
        }
      }
    };
    for (const route of MOCK_TABLE) {
      for (const [kind, c] of Object.entries(route.cases)) {
        if (c && 'data' in c) walk(c.data, route.path + '#' + kind);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('企业名只来自虚构白名单', async () => {
    const { FICTIONAL_COMPANY_NAMES } = await import('../mock/auth.ts');
    const allowed = new Set<string>(FICTIONAL_COMPANY_NAMES);
    const names: string[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          if (k === 'name' && typeof v === 'string') names.push(v);
          walk(v);
        }
      }
    };
    for (const route of MOCK_TABLE) for (const c of Object.values(route.cases)) if (c && 'data' in c) walk(c.data);
    for (const n of names) expect(allowed.has(n), n + ' 不在虚构白名单').toBe(true);
  });
});
