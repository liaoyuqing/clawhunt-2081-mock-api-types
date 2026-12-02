/**
 * 离线演示入口二：资源列表。
 *
 * 与首页同样先挂网络守卫再渲染，指标条给出实测的数据来源、HTTP 状态、数据节点数与网络请求次数。
 */

import '../src/styles.css';
import { renderMockResources } from '../pages/dev/mockResources.ts';
import { installNetGuard } from '../pages/dev/netGuard.ts';
import { mountMetrics } from './metrics.ts';

const guard = installNetGuard();
const root = document.getElementById('app');
if (!root) throw new Error('缺少 #app 容器');

const slot = document.createElement('section');
root.appendChild(slot);

void renderMockResources(slot).then((result) => {
  mountMetrics(root, {
    title: '资源列表',
    source: result.source,
    status: result.status,
    nodes: result.nodes,
    networkCalls: guard.calls,
    route: '/api/mini/resources',
  });
});
