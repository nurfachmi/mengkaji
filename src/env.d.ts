/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly BASE_URL: string;
  readonly PUBLIC_REPO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
