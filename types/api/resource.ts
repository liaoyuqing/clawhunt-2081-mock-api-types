/**
 * resource 领域：资源列表与资源详情。
 *
 * 列表与详情共用 ResourceItem，字段名与后端 Pydantic schema 保持 snake_case。
 */

export interface ResourceListReq {
  page: number;
  page_size: number;
  keyword?: string;
  industry?: string;
}

export interface ResourceItem {
  id: string;
  name: string;
  short_name: string;
  industry_tags: string[];
  street_name: string;
  resource_count: number;
  verified: boolean;
}

export interface ResourceListResp {
  items: ResourceItem[];
  total: number;
  has_more: boolean;
}

export interface ResourceDetailReq {
  id: string;
}

/** 资源详情：在列表字段基础上补充描述与开通时间。 */
export interface ResourceDetailResp extends ResourceItem {
  description: string;
  /** 对接渠道：走会员服务台，不在小程序里直连联系方式。 */
  service_channel: 'membership_desk';
  opened_at: string;
}
