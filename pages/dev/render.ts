/**
 * 演示页共用的极简渲染工具。
 *
 * 本单不引入 UI 框架：小程序端的页面由各页面工单实现，
 * 这里只用原生 DOM 拼出可截图的结构，文本全部来自 mock 数据。
 */

/** 创建带类名的元素。 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 统计容器内的数据节点数量。 */
export function countDataNodes(container: HTMLElement): number {
  return container.querySelectorAll('[data-mock-node]').length;
}
