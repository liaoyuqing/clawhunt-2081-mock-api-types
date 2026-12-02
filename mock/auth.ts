/**
 * auth 领域 mock 数据。
 *
 * 全部为虚构数据：企业名取自虚构白名单，手机号只保留服务端下发的打码片段，
 * 不含完整手机号、邮箱、微信号等任何联系方式。
 */

import type { AuthError, LoginResp, PhoneCheckResp } from '../types/api/auth.ts';
import type { MockRoute } from '../types/api/mock.ts';

/** 虚构企业名白名单。 */
export const FICTIONAL_COMPANY_NAMES = [
  '示例科技有限公司',
  '样例智能制造有限公司',
  '示例供应链管理有限公司',
  '样例新材料有限公司',
] as const;

/** 打码后的联系方式片段：不含完整号码，不会被手机号正则命中。 */
export const PHONE_MASKED_SAMPLE = '138****0000';

export const LOGIN_NORMAL: LoginResp = {
  token: 'mock-access-token-0000',
  expires_in: 7200,
  member: {
    id: 'mem-mock-0001',
    nickname: '演示会员',
    phone_masked: PHONE_MASKED_SAMPLE,
  },
};

export const LOGIN_FORBIDDEN: AuthError = {
  code: 'AUTH_FORBIDDEN',
  message: '当前账号未开通会员空间权限',
};

export const LOGIN_INVALID: AuthError = {
  code: 'AUTH_INVALID_CODE',
  message: '登录凭证已失效，请重新授权',
};

export const PHONE_CHECK_NORMAL: PhoneCheckResp = {
  matched: true,
  member_id: 'mem-mock-0001',
  member_name: FICTIONAL_COMPANY_NAMES[0],
};

export const PHONE_CHECK_EMPTY: PhoneCheckResp = {
  matched: false,
  member_id: null,
  member_name: null,
};

export const PHONE_CHECK_INVALID: AuthError = {
  code: 'AUTH_DIGEST_INVALID',
  message: '手机号摘要格式不正确',
};

/** auth 领域的 mock 路由表。 */
export const AUTH_MOCK_ROUTES: MockRoute[] = [
  {
    method: 'POST',
    path: '/api/mini/auth/login',
    cases: {
      normal: { status: 200, data: LOGIN_NORMAL },
      forbidden: { status: 403, error: LOGIN_FORBIDDEN },
      invalid: { status: 422, error: LOGIN_INVALID },
    },
  },
  {
    method: 'POST',
    path: '/api/mini/auth/phone-check',
    cases: {
      normal: { status: 200, data: PHONE_CHECK_NORMAL },
      empty: { status: 200, data: PHONE_CHECK_EMPTY },
      invalid: { status: 422, error: PHONE_CHECK_INVALID },
    },
  },
];
