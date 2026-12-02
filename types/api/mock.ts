/**
 * mock 表结构：mock 数据是数据，不是分支。
 *
 * 每条路由登记若干分支（cases），正常分支必须存在，异常分支按需补充。
 */

import type { ApiError, HttpMethod } from './common.ts';

export type MockCaseKind = 'normal' | 'empty' | 'forbidden' | 'invalid';

export interface MockCase {
  status: number;
  /** 固定延迟覆盖（毫秒）；缺省时由 request 层在配置区间内随机取值。 */
  delay_ms?: number;
  data?: unknown;
  error?: ApiError;
}

export interface MockRoute {
  method: HttpMethod;
  /** 路径模板，参数用 {name} 表示，例如 /api/mini/resources/{id}。 */
  path: string;
  cases: Partial<Record<MockCaseKind, MockCase>> & { normal: MockCase };
}
