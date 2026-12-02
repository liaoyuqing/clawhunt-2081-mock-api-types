/**
 * home 领域 mock 数据：首页横幅、入口宫格、推荐资源与公告。
 *
 * 全部为虚构数据；推荐资源引用的资源条目来自 resource 领域，字段名保持 snake_case。
 */

import type { HomeResp } from '../types/api/home.ts';
import type { MockRoute } from '../types/api/mock.ts';
import { FICTIONAL_COMPANY_NAMES } from './auth.ts';

export const HOME_NORMAL: HomeResp = {
  banners: [
    {
      id: 'ban-mock-0001',
      title: '会员空间产业资源季',
      subtitle: '示例科技与样例智能制造达成场景合作',
      image_path: '/assets/banner-mock-0001.svg',
      theme_color: '#1f6feb',
      link_type: 'resource',
      link_value: 'res-mock-0001',
      order: 1,
    },
    {
      id: 'ban-mock-0002',
      title: '资源对接工作台上线',
      subtitle: '会员可在小程序直接提交资源需求',
      image_path: '/assets/banner-mock-0002.svg',
      theme_color: '#2da44e',
      link_type: 'notice',
      link_value: 'not-mock-0001',
      order: 2,
    },
  ],
  entries: [
    { id: 'ent-mock-0001', title: '资源对接', icon_text: '资', route: '/pages/dev/mock-resources', order: 1 },
    { id: 'ent-mock-0002', title: '知识库', icon_text: '知', route: '/pages/dev/mock-knowledge', order: 2 },
    { id: 'ent-mock-0003', title: '商机流转', icon_text: '商', route: '/pages/dev/mock-opportunity', order: 3 },
    { id: 'ent-mock-0004', title: '会员服务台', icon_text: '服', route: '/pages/dev/mock-service', order: 4 },
  ],
  recommends: [
    {
      id: 'rec-mock-0001',
      resource_id: 'res-mock-0001',
      name: FICTIONAL_COMPANY_NAMES[0],
      short_name: '示例科技',
      industry: '智能制造',
      summary: '提供精密结构件打样与批量交付',
    },
    {
      id: 'rec-mock-0002',
      resource_id: 'res-mock-0002',
      name: FICTIONAL_COMPANY_NAMES[1],
      short_name: '样例智造',
      industry: '工业自动化',
      summary: '产线改造与设备维护服务',
    },
    {
      id: 'rec-mock-0003',
      resource_id: 'res-mock-0003',
      name: FICTIONAL_COMPANY_NAMES[2],
      short_name: '样例供应链',
      industry: '供应链服务',
      summary: '仓配一体化与跨境物流方案',
    },
  ],
  notices: [
    { id: 'not-mock-0001', title: '会员空间平台第一期试运行公告', published_at: '2026-12-01T09:00:00+08:00' },
    { id: 'not-mock-0002', title: '资源对接流程与资料清单更新', published_at: '2026-12-02T09:00:00+08:00' },
  ],
  generated_at: '2026-12-02T10:00:00+08:00',
};

/** 首页空数据分支：各集合为空，页面据此渲染空态而不是崩溃。 */
export const HOME_EMPTY: HomeResp = {
  banners: [],
  entries: [],
  recommends: [],
  notices: [],
  generated_at: '2026-12-02T10:00:00+08:00',
};

export const HOME_FORBIDDEN = {
  code: 'HOME_FORBIDDEN',
  message: '当前账号未开通首页访问权限',
};

/** home 领域的 mock 路由表。 */
export const HOME_MOCK_ROUTES: MockRoute[] = [
  {
    method: 'GET',
    path: '/api/mini/home',
    cases: {
      normal: { status: 200, data: HOME_NORMAL },
      empty: { status: 200, data: HOME_EMPTY },
      forbidden: { status: 403, error: HOME_FORBIDDEN },
    },
  },
];
