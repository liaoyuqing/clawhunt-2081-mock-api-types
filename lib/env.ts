/**
 * 兼容入口：实际定义在 config/env.ts。
 *
 * 需求把 USE_MOCK 开关放在 config/env.ts，页面工单历史上按 lib/env.ts 引用，
 * 这里只做转发，开关的读取点仍然只有 config/env.ts 一处。
 */

export {
  USE_MOCK,
  MOCK_DELAY_MIN_MS,
  MOCK_DELAY_MAX_MS,
  mergedEnv,
  resolveUseMock,
} from '../config/env.ts';
export type { EnvSnapshot } from '../config/env.ts';
