/**
 * 离线演示入口一：首页。
 *
 * 构建成自包含 HTML 后可直接用浏览器打开，不启动任何服务、不访问任何后端：
 * 页面先挂网络守卫（fetch / XHR 全部抛错），再渲染 mock 数据，
 * 底部指标条显示「数据来源 / HTTP 状态 / 网络请求次数」三项实测值。
 */

import '../src/styles.css';
import { renderMockHome } from '../pages/dev/mockHome.ts';
import { installNetGuard } from '../pages/dev/netGuard.ts';
import { mountMetrics } from './metrics.ts';

const guard = installNetGuard();
const root = document.getElementById('app');
if (!root) throw new Error('缺少 #app 容器');

const slot = document.createElement('section');
root.appendChild(slot);

void renderMockHome(slot).then((result) => {
  mountMetrics(root, {
    title: '首页',
    source: result.source,
    status: result.status,
    nodes: result.nodes,
    networkCalls: guard.calls,
    route: '/api/mini/home',
  });
});
