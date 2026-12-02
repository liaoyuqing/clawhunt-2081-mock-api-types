/**
 * mock 数据类型门禁。
 *
 * 用 tsc 校验全部 mock 数据符合 types/api 下的类型定义：
 * 本文件是唯一入口，import 全部 mock 与 types，tsconfig.check.json 打开 strict 与 noEmit。
 *
 * 正常情况退出码 0；把任一 mock 字段类型改错后退出码非 0，且输出含 TS 错误码与 mock 文件名。
 *
 * 运行：npm run check:mock-types
 */

import type { LoginResp, PhoneCheckResp } from '../types/api/auth.ts';
import type { HomeResp } from '../types/api/home.ts';
import type { ResourceDetailResp, ResourceListResp } from '../types/api/resource.ts';
import {
  LOGIN_NORMAL,
  PHONE_CHECK_EMPTY,
  PHONE_CHECK_NORMAL,
} from '../mock/auth.ts';
import { HOME_EMPTY, HOME_NORMAL } from '../mock/home.ts';
import {
  RESOURCE_DETAIL_NORMAL,
  RESOURCE_LIST_EMPTY,
  RESOURCE_LIST_NORMAL,
} from '../mock/resource.ts';

/**
 * 每个 mock 数据点声明期望的类型。
 * 变量一旦被赋值成不兼容的类型，tsc 在这里报 TS2322 并指出本文件行号；
 * 同时 mock 源文件里的字面量本身也会被上下文类型检查，
 * 因此故意改错 mock 文件里的字段类型时，错误会直接指向该 mock 文件。
 */
export const TYPED_MOCK_POINTS: {
  name: string;
  value: LoginResp | PhoneCheckResp | HomeResp | ResourceListResp | ResourceDetailResp;
}[] = [
  { name: 'auth.login.normal', value: LOGIN_NORMAL },
  { name: 'auth.phone_check.normal', value: PHONE_CHECK_NORMAL },
  { name: 'auth.phone_check.empty', value: PHONE_CHECK_EMPTY },
  { name: 'home.normal', value: HOME_NORMAL },
  { name: 'home.empty', value: HOME_EMPTY },
  { name: 'resource.list.normal', value: RESOURCE_LIST_NORMAL },
  { name: 'resource.list.empty', value: RESOURCE_LIST_EMPTY },
  { name: 'resource.detail.normal', value: RESOURCE_DETAIL_NORMAL },
];

/** 汇总点位数量，供证据脚本引用。 */
export const MOCK_TYPE_POINT_COUNT = TYPED_MOCK_POINTS.length;
