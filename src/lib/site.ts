const repoUrl =
  import.meta.env.PUBLIC_REPO_URL || 'https://github.com/username/mengkaji';

export const SITE = {
  name: 'Mengkaji',
  tagline: 'Kajian Islam pilihan',
  description:
    'Kumpulan kajian Islam pilihan, tersusun rapi berdasarkan penceramah dan tema. Simpan daftar tonton dan lanjutkan kajianmu kapan saja.',
  repoUrl,
  repoLabel: 'GitHub',
  locale: 'id-ID',
} as const;
