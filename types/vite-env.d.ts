interface ImportMetaEnv {
  readonly USE_MOCK?: string;
  readonly VITE_USE_MOCK?: string;
  readonly MOCK_DELAY_MIN_MS?: string;
  readonly MOCK_DELAY_MAX_MS?: string;
}

interface ImportMeta {
  readonly env?: ImportMetaEnv;
}
