/**
 * home 领域：首页聚合。
 *
 * 首页一次性返回横幅、入口宫格、推荐资源与公告，避免小程序首屏多次请求。
 */

export interface HomeBanner {
  id: string;
  title: string;
  subtitle: string;
  /** 站内相对资源路径，离线渲染不依赖任何外部服务。 */
  image_path: string;
  theme_color: string;
  link_type: 'resource' | 'notice' | 'none';
  link_value: string;
  order: number;
}

export interface HomeEntry {
  id: string;
  title: string;
  icon_text: string;
  route: string;
  order: number;
}

export interface HomeRecommend {
  id: string;
  resource_id: string;
  name: string;
  short_name: string;
  industry: string;
  summary: string;
}

export interface HomeNotice {
  id: string;
  title: string;
  published_at: string;
}

/** 首页聚合响应。 */
export interface HomeResp {
  banners: HomeBanner[];
  entries: HomeEntry[];
  recommends: HomeRecommend[];
  notices: HomeNotice[];
  generated_at: string;
}
