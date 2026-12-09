/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROSPEK_OS_HOST?: string;
  readonly VITE_HDJ_OS_HOST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
