/**
 * mock 表：按「方法 + 路径模板」登记的数据表。
 *
 * request 层在唯一出口按方法与路径匹配本表；命中即返回登记的 {status, data}，
 * 未命中才走真实通道。mock 是数据不是分支，因此本表不包含任何 if 判断。
 */

import type { MockRoute } from '../types/api/mock.ts';
import { AUTH_MOCK_ROUTES } from './auth.ts';
import { HOME_MOCK_ROUTES } from './home.ts';
import { RESOURCE_MOCK_ROUTES } from './resource.ts';

/** 全部 mock 路由。 */
export const MOCK_TABLE: MockRoute[] = [
  ...AUTH_MOCK_ROUTES,
  ...HOME_MOCK_ROUTES,
  ...RESOURCE_MOCK_ROUTES,
];

export { AUTH_MOCK_ROUTES, HOME_MOCK_ROUTES, RESOURCE_MOCK_ROUTES };
export * from './auth.ts';
export * from './home.ts';
export * from './resource.ts';
