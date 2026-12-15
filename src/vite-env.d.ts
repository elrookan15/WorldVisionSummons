/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NANO_BANANA_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
