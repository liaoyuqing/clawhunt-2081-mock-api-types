/**
 * auth 领域：登录与手机号比对。
 *
 * 说明：手机号一类联系方式在小程序侧不回传明文，只传服务端下发的一次性摘要，
 * 登录响应里的联系方式也只保留打码片段，因此契约与 mock 数据都不含真实联系方式。
 */

import type { ApiError } from './common.ts';

/** 登录请求。 */
export interface LoginReq {
  code: string;
  channel: 'miniprogram';
}

/** 会员概要。 */
export interface MemberBrief {
  id: string;
  nickname: string;
  /** 已打码的联系方式片段，形如 138****0000，不含完整手机号。 */
  phone_masked: string;
}

/** 登录响应。 */
export interface LoginResp {
  token: string;
  expires_in: number;
  member: MemberBrief;
}

/** 手机号比对请求：只传摘要，不传明文手机号。 */
export interface PhoneCheckReq {
  phone_digest: string;
}

/** 手机号比对响应。 */
export interface PhoneCheckResp {
  matched: boolean;
  member_id: string | null;
  member_name: string | null;
}

/** auth 领域异常分支的错误体。 */
export interface AuthError extends ApiError {
  code: 'AUTH_INVALID_CODE' | 'AUTH_FORBIDDEN' | 'AUTH_DIGEST_INVALID';
}
