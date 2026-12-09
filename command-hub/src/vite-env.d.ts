/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROSPEK_OS_HOST?: string;
  readonly VITE_HDJ_OS_HOST?: string;
  readonly VITE_PROSPEK_UI_HOST?: string;
  readonly VITE_HDJ_UI_HOST?: string;
  readonly VITE_HDJ_OS_USER?: string;
  readonly VITE_HDJ_OS_PASS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
