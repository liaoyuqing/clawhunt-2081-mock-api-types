// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { renderMockHome } from '../pages/dev/mockHome.ts';
import { renderMockResources } from '../pages/dev/mockResources.ts';
import { installNetGuard, type NetGuard } from '../pages/dev/netGuard.ts';

let guard: NetGuard | null = null;

afterEach(() => {
  guard?.restore();
  guard = null;
  document.body.innerHTML = '';
});

describe('演示页在无后端条件下渲染 mock 数据（AC1 的机读证据）', () => {
  it('首页：挂上网络守卫后仍渲染出数据节点，且网络请求计数为 0', async () => {
    guard = installNetGuard();
    const container = document.createElement('section');
    document.body.appendChild(container);

    const res = await renderMockHome(container);

    expect(res.source).toBe('mock');
    expect(res.status).toBe(200);
    expect(res.nodes).toBeGreaterThan(0);
    expect(guard.calls).toBe(0);
    // 文本来自 mock 数据本身
    expect(container.textContent).toContain('会员空间 · 首页');
    expect(container.querySelectorAll('[data-mock-node="banner"]').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-mock-node="recommend"]').length).toBeGreaterThan(0);
  });

  it('资源列表：挂上网络守卫后仍渲染 3 条以上资源，且网络请求计数为 0', async () => {
    guard = installNetGuard();
    const container = document.createElement('section');
    document.body.appendChild(container);

    const res = await renderMockResources(container);

    expect(res.source).toBe('mock');
    expect(res.status).toBe(200);
    expect(res.nodes).toBeGreaterThanOrEqual(3);
    expect(guard.calls).toBe(0);
    const rows = container.querySelectorAll('[data-mock-node="resource"]');
    expect(rows.length).toBeGreaterThanOrEqual(3);
  });

  it('两个演示页在同一容器互不污染：先渲染首页再渲染列表，列表节点类型正确', async () => {
    guard = installNetGuard();
    const container = document.createElement('section');
    document.body.appendChild(container);
    await renderMockHome(container);
    const before = container.querySelectorAll('[data-mock-node="resource"]').length;
    await renderMockResources(container);
    expect(before).toBe(0);
    expect(container.querySelectorAll('[data-mock-node="resource"]').length).toBeGreaterThanOrEqual(3);
    expect(guard.calls).toBe(0);
  });
});
