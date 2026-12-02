/**
 * 演示页指标条。
 *
 * 把本次渲染的实测值直接写进页面，截图即可作为「无后端也渲染出 mock 数据」的可见证据：
 * 数据来源、HTTP 状态、数据节点数、网络请求次数都是运行时算出来的，不是写死的文案。
 */

/** 指标数据。 */
export interface DemoMetrics {
  title: string;
  source: string;
  status: number;
  nodes: number;
  networkCalls: number;
  route: string;
}

/** 把指标条插到容器底部。 */
export function mountMetrics(root: HTMLElement, metrics: DemoMetrics): void {
  const bar = document.createElement('div');
  bar.className = 'metrics-bar';
  bar.setAttribute('data-metrics', 'ac1');

  const keys: Array<[string, string]> = [
    ['页面', metrics.title],
    ['接口', metrics.route],
    ['数据来源', metrics.source],
    ['HTTP 状态', String(metrics.status)],
    ['数据节点', String(metrics.nodes)],
    ['网络请求次数', String(metrics.networkCalls)],
  ];

  for (const [label, value] of keys) {
    const cell = document.createElement('span');
    cell.className = 'metrics-cell';
    cell.setAttribute('data-label', label);

    const name = document.createElement('span');
    name.className = 'metrics-label';
    name.textContent = label + '：';

    const val = document.createElement('span');
    val.className = 'metrics-value';
    val.textContent = value;

    cell.appendChild(name);
    cell.appendChild(val);
    bar.appendChild(cell);
  }

  root.appendChild(bar);
}
