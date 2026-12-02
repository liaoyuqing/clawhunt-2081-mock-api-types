/**
 * resource 领域 mock 数据：资源列表与资源详情。
 *
 * 全部为虚构数据；企业名取自虚构白名单，条目不含任何联系方式字段。
 */

import type { ResourceDetailResp, ResourceListResp } from '../types/api/resource.ts';
import type { MockRoute } from '../types/api/mock.ts';
import { FICTIONAL_COMPANY_NAMES } from './auth.ts';

export const RESOURCE_LIST_NORMAL: ResourceListResp = {
  items: [
    {
      id: 'res-mock-0001',
      name: FICTIONAL_COMPANY_NAMES[0],
      short_name: '示例科技',
      industry_tags: ['智能制造', '精密结构件'],
      street_name: '示例路 1 号',
      resource_count: 12,
      verified: true,
    },
    {
      id: 'res-mock-0002',
      name: FICTIONAL_COMPANY_NAMES[1],
      short_name: '样例智造',
      industry_tags: ['工业自动化', '设备维护'],
      street_name: '样例大道 8 号',
      resource_count: 7,
      verified: true,
    },
    {
      id: 'res-mock-0003',
      name: FICTIONAL_COMPANY_NAMES[2],
      short_name: '样例供应链',
      industry_tags: ['供应链服务', '仓配一体化'],
      street_name: '示例街 22 号',
      resource_count: 3,
      verified: false,
    },
    {
      id: 'res-mock-0004',
      name: FICTIONAL_COMPANY_NAMES[3],
      short_name: '样例新材',
      industry_tags: ['新材料'],
      street_name: '样例街 30 号',
      resource_count: 0,
      verified: false,
    },
  ],
  total: 4,
  has_more: false,
};

/** 空列表分支：items 为空数组，total 为 0。 */
export const RESOURCE_LIST_EMPTY: ResourceListResp = {
  items: [],
  total: 0,
  has_more: false,
};

/** 分页越界分支：page 超出范围时返回空列表而不是报错。 */
export const RESOURCE_LIST_OUT_OF_RANGE: ResourceListResp = {
  items: [],
  total: 4,
  has_more: false,
};

export const RESOURCE_LIST_FORBIDDEN = {
  code: 'RESOURCE_FORBIDDEN',
  message: '当前账号无权查看资源列表',
};

export const RESOURCE_LIST_INVALID = {
  code: 'RESOURCE_QUERY_INVALID',
  message: '分页参数非法：page 必须大于 0',
};

export const RESOURCE_DETAIL_NORMAL: ResourceDetailResp = {
  id: 'res-mock-0001',
  name: FICTIONAL_COMPANY_NAMES[0],
  short_name: '示例科技',
  industry_tags: ['智能制造', '精密结构件'],
  street_name: '示例路 1 号',
  resource_count: 12,
  verified: true,
  description: '提供精密结构件打样与批量交付，支持会员按批次预约产能。',
  service_channel: 'membership_desk',
  opened_at: '2025-11-20T10:00:00+08:00',
};

export const RESOURCE_DETAIL_NOT_FOUND = {
  code: 'RESOURCE_NOT_FOUND',
  message: '资源不存在或已下架',
};

/** resource 领域的 mock 路由表。 */
export const RESOURCE_MOCK_ROUTES: MockRoute[] = [
  {
    method: 'GET',
    path: '/api/mini/resources',
    cases: {
      normal: { status: 200, data: RESOURCE_LIST_NORMAL },
      empty: { status: 200, data: RESOURCE_LIST_EMPTY },
      forbidden: { status: 403, error: RESOURCE_LIST_FORBIDDEN },
      invalid: { status: 422, error: RESOURCE_LIST_INVALID },
    },
  },
  {
    method: 'GET',
    path: '/api/mini/resources/{id}',
    cases: {
      normal: { status: 200, data: RESOURCE_DETAIL_NORMAL },
      empty: { status: 404, error: RESOURCE_DETAIL_NOT_FOUND },
      forbidden: { status: 403, error: RESOURCE_LIST_FORBIDDEN },
    },
  },
];
