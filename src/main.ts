/**
 * 演示入口。
 *
 * 页面启动前先挂上网络守卫（fetch / XMLHttpRequest 全部抛错），
 * 因此渲染成功的唯一可能来源是本地 mock 表。
 * 页面底部显示网络调用计数，实测应为 0。
 *
 * 用法：
 *   npm run dev 后打开 /#/home 看首页，/#/resources 看资源列表。
 */

import './styles.css';
import { renderMockHome } from '../pages/dev/mockHome.ts';
import { renderMockResources } from '../pages/dev/mockResources.ts';
import { installNetGuard } from '../pages/dev/netGuard.ts';

const guard = installNetGuard();

const root = document.getElementById('app');
if (!root) {
  throw new Error('缺少 #app 容器');
}

const statusBar = document.createElement('div');
statusBar.className = 'status-bar';

const statusText = document.createElement('span');
statusText.className = 'status-text';
statusBar.appendChild(statusText);

root.appendChild(statusBar);

const homeSlot = document.createElement('section');
homeSlot.className = 'slot slot-home';
const resourceSlot = document.createElement('section');
resourceSlot.className = 'slot slot-resources';

root.appendChild(homeSlot);
root.appendChild(resourceSlot);

function updateStatus(): void {
  statusText.textContent =
    'USE_MOCK 开关：开启｜网络请求次数：' + guard.calls + '（守卫已拦截全部 fetch 与 XHR）';
}

async function render(route: string): Promise<void> {
  updateStatus();
  if (route === 'home') {
    homeSlot.hidden = false;
    resourceSlot.hidden = true;
    await renderMockHome(homeSlot);
  } else if (route === 'resources') {
    homeSlot.hidden = true;
    resourceSlot.hidden = false;
    await renderMockResources(resourceSlot);
  } else {
    homeSlot.hidden = false;
    resourceSlot.hidden = false;
    await renderMockHome(homeSlot);
    await renderMockResources(resourceSlot);
  }
  updateStatus();
}

function currentRoute(): string {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return raw === 'home' || raw === 'resources' ? raw : 'all';
}

window.addEventListener('hashchange', () => {
  void render(currentRoute());
});

void render(currentRoute());
