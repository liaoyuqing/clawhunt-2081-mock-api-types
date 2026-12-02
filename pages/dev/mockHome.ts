/**
 * 演示页一：首页（home 领域）。
 *
 * 数据全部来自 mock 表，页面不写死任何展示文案：
 * 标题、入口名、推荐条目都取自 mock 数据，改 mock 页面文本随之变化。
 */

import type { HomeResp } from '../../types/api/home.ts';
import { request } from '../../lib/request.ts';
import { el } from './render.ts';

/** 演示页渲染结果。 */
export interface HomeRender {
  /** 渲染出的数据节点数量。 */
  nodes: number;
  /** 数据来源。 */
  source: string;
  /** HTTP 状态码。 */
  status: number;
}

/** 渲染首页。 */
export async function renderMockHome(container: HTMLElement): Promise<HomeRender> {
  const result = await request<HomeResp>('GET', '/api/mini/home', undefined, {
    deps: { useMock: true, sleep: async () => {} },
  });

  container.replaceChildren();
  container.className = 'page page-home';

  const head = el('div', 'page-head');
  head.appendChild(el('h1', 'page-title', '会员空间 · 首页'));
  head.appendChild(el('p', 'page-meta', '数据来源：' + result.source + '｜HTTP ' + result.status));
  container.appendChild(head);

  const data = result.data;
  if (!data) {
    const err = el('p', 'page-error', result.error?.message ?? '加载失败');
    err.setAttribute('data-mock-node', 'error');
    container.appendChild(err);
    return { nodes: 1, source: result.source, status: result.status };
  }

  const bannerBox = el('section', 'banners');
  for (const banner of data.banners) {
    const item = el('article', 'banner');
    item.setAttribute('data-mock-node', 'banner');
    item.style.setProperty('--theme-color', banner.theme_color);
    item.appendChild(el('h2', 'banner-title', banner.title));
    item.appendChild(el('p', 'banner-subtitle', banner.subtitle));
    bannerBox.appendChild(item);
  }
  container.appendChild(bannerBox);

  const entryBox = el('section', 'entries');
  for (const entry of data.entries) {
    const item = el('div', 'entry');
    item.setAttribute('data-mock-node', 'entry');
    item.appendChild(el('span', 'entry-icon', entry.icon_text));
    item.appendChild(el('span', 'entry-title', entry.title));
    entryBox.appendChild(item);
  }
  container.appendChild(entryBox);

  const recBox = el('section', 'recommends');
  for (const rec of data.recommends) {
    const item = el('article', 'recommend');
    item.setAttribute('data-mock-node', 'recommend');
    item.appendChild(el('h3', 'recommend-name', rec.name));
    item.appendChild(el('p', 'recommend-industry', rec.industry));
    item.appendChild(el('p', 'recommend-summary', rec.summary));
    recBox.appendChild(item);
  }
  container.appendChild(recBox);

  const noticeBox = el('section', 'notices');
  for (const notice of data.notices) {
    const item = el('li', 'notice');
    item.setAttribute('data-mock-node', 'notice');
    item.appendChild(el('span', 'notice-title', notice.title));
    item.appendChild(el('span', 'notice-time', notice.published_at));
    noticeBox.appendChild(item);
  }
  container.appendChild(noticeBox);

  return {
    nodes: container.querySelectorAll('[data-mock-node]').length,
    source: result.source,
    status: result.status,
  };
}
