/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AOMI_BASE_URL?: string
  readonly VITE_AOMI_AGENT?: string
  readonly VITE_AOMI_API_KEY?: string
  readonly VITE_CHAIN_ID?: string
  readonly VITE_KEEPIT_ADDRESS?: string
  readonly VITE_WALLETCONNECT_PROJECT_ID?: string
  readonly VITE_REPO_URL?: string
  readonly VITE_X_HANDLE?: string
  readonly VITE_CONTACT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
