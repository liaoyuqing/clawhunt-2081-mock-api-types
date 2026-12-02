/**
 * 演示用的网络守卫。
 *
 * 挂上之后所有 fetch / XMLHttpRequest 都会被计数并抛错，
 * 页面因此无法从任何后端取到数据；页面渲染成功即证明数据来自本地 mock 表。
 */

/** 网络调用计数。 */
export interface NetGuard {
  /** 尝试发起的网络请求次数。 */
  calls: number;
  /** 解除守卫。 */
  restore: () => void;
}

/** 挂上网络守卫。 */
export function installNetGuard(target: Window & typeof globalThis = window): NetGuard {
  const state: NetGuard = { calls: 0, restore: () => {} };

  const originalFetch = target.fetch;
  target.fetch = function guardedFetch(...args: unknown[]): Promise<never> {
    state.calls += 1;
    void args;
    return Promise.reject(new Error('演示环境已禁用网络请求'));
  } as typeof target.fetch;

  const xhrCtor = target.XMLHttpRequest as unknown as { prototype: Record<string, unknown> } | undefined;
  const proto = xhrCtor?.prototype;
  const originalOpen = proto ? proto.open : undefined;
  const openFn = typeof originalOpen === 'function' ? (originalOpen as (...args: unknown[]) => void) : undefined;

  if (proto && openFn) {
    proto.open = function patchedOpen(...args: unknown[]): void {
      state.calls += 1;
      void args;
      throw new Error('演示环境已禁用网络请求');
    };
  }

  state.restore = () => {
    target.fetch = originalFetch;
    if (proto && openFn) proto.open = originalOpen;
  };

  return state;
}
