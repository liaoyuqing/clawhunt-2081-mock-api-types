/**
 * 请求层唯一出口。
 *
 * USE_MOCK 开关只在这里生效一次：命中 mock 表就返回登记的响应，
 * 未命中才调用真实适配器。这样「无后端可渲染」是机制保证的，而不是巧合。
 * 真实请求与 mock 请求返回同一种结构，页面代码不需要区分来源。
 */

import type { ApiError, HttpMethod } from '../types/api/common.ts';
import { resolveUseMock } from '../config/env.ts';
import { dispatchMock, type MockTable } from './mockDispatch.ts';
import type { MockCaseKind } from '../types/api/mock.ts';

/** 统一请求结果。 */
export interface RequestResult<T> {
  status: number;
  data: T | null;
  error: ApiError | null;
  /** 数据来源：mock 表或真实通道。 */
  source: 'mock' | 'network';
  /** 命中的路径模板（mock 通道才有）。 */
  template: string | null;
  /** 捕获到的路径参数。 */
  params: Record<string, string>;
  /** 本次实际延迟毫秒数。 */
  delay_ms: number;
}

/** 真实通道适配器签名。 */
export type NetworkAdapter = <T>(method: HttpMethod, path: string, body?: unknown) => Promise<RequestResult<T>>;

/**
 * 默认真实适配器：接入后端时替换实现。
 *
 * 本单不联调真实后端，因此这里不发起任何网络请求，只返回明确的错误码，
 * 避免在无后端环境下把错误伪装成空数据。
 */
export const networkAdapter: NetworkAdapter = async <T>(method: HttpMethod, path: string): Promise<RequestResult<T>> => {
  const error: ApiError = {
    code: 'NETWORK_ADAPTER_NOT_IMPLEMENTED',
    message: '真实请求适配器尚未接入：' + method + ' ' + path + '；本地开发请开启 USE_MOCK',
  };
  return { status: 0, data: null, error, source: 'network', template: null, params: {}, delay_ms: 0 };
};

/** 请求层依赖，可在测试里替换。 */
export interface RequestDeps {
  useMock: boolean;
  adapter: NetworkAdapter;
  /** 路由表，缺省用 MOCK_TABLE。 */
  table?: MockTable;
  sleep: (ms: number) => Promise<void>;
}

/** 默认依赖：延迟区间与 config/env.ts 一致。 */
export function defaultDeps(overrides: Partial<RequestDeps> = {}): RequestDeps {
  return {
    useMock: resolveUseMock(),
    adapter: networkAdapter,
    sleep: (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); }),
    ...overrides,
  };
}

/** 发出一次请求：mock 命中时返回 mock 数据，否则交给真实适配器。 */
export async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: {
    branch?: MockCaseKind;
    deps?: Partial<RequestDeps>;
  } = {},
): Promise<RequestResult<T>> {
  const deps = defaultDeps(options.deps);
  if (!deps.useMock) {
    return deps.adapter<T>(method, path, body);
  }

  const hit = dispatchMock(method, path, { branch: options.branch, table: deps.table });
  if (!hit.matched) {
    const error: ApiError = {
      code: 'MOCK_ROUTE_NOT_FOUND',
      message: 'mock 表未登记该路由：' + method + ' ' + path,
    };
    return { status: 0, data: null, error, source: 'mock', template: null, params: {}, delay_ms: 0 };
  }

  if (hit.delay_ms > 0) await deps.sleep(hit.delay_ms);

  return {
    status: hit.status,
    data: (hit.data ?? null) as T | null,
    error: hit.error ?? null,
    source: 'mock',
    template: hit.template,
    params: hit.params,
    delay_ms: hit.delay_ms,
  };
}
