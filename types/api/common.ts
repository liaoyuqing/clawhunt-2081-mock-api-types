/**
 * 通用契约结构。
 *
 * 约定：契约层类型即传输层类型，字段名与后端 Pydantic schema 保持一致的 snake_case，
 * 适配层不做任何大小写转换。需要驼峰的页面请自行维护视图模型函数。
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** 后端统一错误结构。 */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}

/** 统一响应信封。 */
export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

/** 分页请求公共字段。 */
export interface PageQuery {
  page: number;
  page_size: number;
}

/** 分页响应公共字段。 */
export interface PageMeta extends PageQuery {
  total: number;
  has_more: boolean;
}
