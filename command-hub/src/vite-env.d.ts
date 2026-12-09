/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROSPEK_OS_HOST?: string;
  readonly VITE_HDJ_OS_HOST?: string;
  readonly VITE_PROSPEK_UI_HOST?: string;
  readonly VITE_HDJ_UI_HOST?: string;
  readonly VITE_HDJ_OS_USER?: string;
  readonly VITE_HDJ_OS_PASS?: string;
  /** Laravel Prospek Business AI (handbook §25) — unused while ECC stand-in is live */
  readonly VITE_PROSPEK_API_TOKEN?: string;
  readonly VITE_PROSPEK_COMPANY_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
