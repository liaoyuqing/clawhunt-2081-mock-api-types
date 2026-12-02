/**
 * 演示页二：资源列表（resource 领域）。
 *
 * 数据全部来自 mock 表，条目文本同样不写死：
 * 企业名、标签、地址、资源条数都取自 mock 数据。
 */

import type { ResourceListResp } from '../../types/api/resource.ts';
import { request } from '../../lib/request.ts';
import { el } from './render.ts';

/** 演示页渲染结果。 */
export interface ResourcesRender {
  /** 渲染出的数据节点数量。 */
  nodes: number;
  /** 数据来源。 */
  source: string;
  /** HTTP 状态码。 */
  status: number;
}

/** 渲染资源列表。 */
export async function renderMockResources(container: HTMLElement): Promise<ResourcesRender> {
  const result = await request<ResourceListResp>(
    'GET',
    '/api/mini/resources?page=1&page_size=10',
    undefined,
    { deps: { useMock: true, sleep: async () => {} } },
  );

  container.replaceChildren();
  container.className = 'page page-resources';

  const head = el('div', 'page-head');
  head.appendChild(el('h1', 'page-title', '会员空间 · 资源列表'));
  head.appendChild(el('p', 'page-meta', '数据来源：' + result.source + '｜HTTP ' + result.status));
  container.appendChild(head);

  const data = result.data;
  if (!data) {
    const err = el('p', 'page-error', result.error?.message ?? '加载失败');
    err.setAttribute('data-mock-node', 'error');
    container.appendChild(err);
    return { nodes: 1, source: result.source, status: result.status };
  }

  const list = el('ul', 'resource-list');
  for (const item of data.items) {
    const li = el('li', 'resource-item');
    li.setAttribute('data-mock-node', 'resource');
    li.appendChild(el('h2', 'resource-name', item.name));
    li.appendChild(el('p', 'resource-short-name', item.short_name));
    li.appendChild(el('p', 'resource-tags', item.industry_tags.join(' · ')));
    li.appendChild(el('p', 'resource-street', item.street_name));
    li.appendChild(el('p', 'resource-count', '资源条目 ' + item.resource_count + ' 项'));
    li.appendChild(el('p', 'resource-verified', item.verified ? '已认证' : '未认证'));
    list.appendChild(li);
  }
  container.appendChild(list);

  const foot = el('div', 'page-foot');
  foot.setAttribute('data-mock-node', 'summary');
  foot.textContent = '共 ' + data.total + ' 条' + (data.has_more ? '（还有更多）' : '');
  container.appendChild(foot);

  return {
    nodes: container.querySelectorAll('[data-mock-node]').length,
    source: result.source,
    status: result.status,
  };
}
