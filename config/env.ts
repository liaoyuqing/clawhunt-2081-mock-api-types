/**
 * 运行环境配置：USE_MOCK 是本地 mock 的唯一开关。
 *
 * 读取点只有本文件的 resolveUseMock 一处：
 *   - 脚本与测试环境读进程环境变量；
 *   - 浏览器构建读 Vite 注入的 import.meta.env。
 * 默认关闭；真实请求与 mock 请求走同一个出口。
 */

/** 可读取的环境变量快照。 */
export interface EnvSnapshot {
  USE_MOCK?: string;
  VITE_USE_MOCK?: string;
  MOCK_DELAY_MIN_MS?: string;
  MOCK_DELAY_MAX_MS?: string;
}

/** 进程环境变量（脚本与测试环境）。 */
function readProcessEnv(): EnvSnapshot {
  const holder = globalThis as { process?: { env?: Record<string, string | undefined> } };
  const env = holder.process?.env ?? {};
  return {
    USE_MOCK: env.USE_MOCK,
    VITE_USE_MOCK: env.VITE_USE_MOCK,
    MOCK_DELAY_MIN_MS: env.MOCK_DELAY_MIN_MS,
    MOCK_DELAY_MAX_MS: env.MOCK_DELAY_MAX_MS,
  };
}

/** 构建期环境变量（Vite 注入；Node 下没有这个对象，按未设置处理）。 */
function readBuildEnv(): EnvSnapshot {
  const env = import.meta.env as Record<string, string | undefined> | undefined;
  if (!env) return {};
  return {
    USE_MOCK: env.USE_MOCK,
    VITE_USE_MOCK: env.VITE_USE_MOCK,
    MOCK_DELAY_MIN_MS: env.MOCK_DELAY_MIN_MS,
    MOCK_DELAY_MAX_MS: env.MOCK_DELAY_MAX_MS,
  };
}

/** 合并两份快照，构建期优先于进程环境。 */
export function mergedEnv(): EnvSnapshot {
  const proc = readProcessEnv();
  const build = readBuildEnv();
  return {
    USE_MOCK: build.USE_MOCK ?? proc.USE_MOCK,
    VITE_USE_MOCK: build.VITE_USE_MOCK ?? proc.VITE_USE_MOCK,
    MOCK_DELAY_MIN_MS: build.MOCK_DELAY_MIN_MS ?? proc.MOCK_DELAY_MIN_MS,
    MOCK_DELAY_MAX_MS: build.MOCK_DELAY_MAX_MS ?? proc.MOCK_DELAY_MAX_MS,
  };
}

/** 把开关字面量解析成布尔值，未设置时返回 false。 */
export function resolveUseMock(env: EnvSnapshot = mergedEnv()): boolean {
  const raw = (env.USE_MOCK ?? env.VITE_USE_MOCK)?.trim().toLowerCase();
  if (!raw) return false;
  return raw === 'true' || raw === '1' || raw === 'yes' || raw === 'on';
}

/** 本地 mock 的默认开关值。 */
export const USE_MOCK: boolean = resolveUseMock();

/** mock 随机延迟区间（毫秒）。 */
export const MOCK_DELAY_MIN_MS = 200;
export const MOCK_DELAY_MAX_MS = 600;
