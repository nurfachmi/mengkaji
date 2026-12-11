# Mengkaji

Kumpulan kajian Islam pilihan yang tersusun berdasarkan **penceramah** dan
**tema**. Situs statis, tanpa akun, dan seluruh fitur personal disimpan di
`localStorage` browser.

- Katalog dari file YAML yang mudah dikontribusikan.
- Halaman penceramah, tema, dan pemutar video yang bisa dibagikan.
- Daftar tonton dan lanjutkan menonton tanpa login.
- Pencarian client-side.
- Deploy otomatis ke GitHub Pages lewat GitHub Actions.

## Stack

- [Astro](https://astro.build/) — static site, content collections untuk YAML.
- Zod — validasi skema konten saat build.
- MiniSearch — pencarian client-side.
- Vanilla TypeScript — watchlist, progress pemutar, tema gelap.
- CSS custom properties — tanpa framework UI.
- GitHub Pages + GitHub Actions.

## Mulai di lokal

Butuh Node.js **22.23.4 atau lebih baru**. Versi yang disarankan ada di
`.nvmrc`.

```bash
nvm use
npm ci
npm run dev
```

Buka `http://localhost:4321/mengkaji/`.

> Base path default adalah `/mengkaji`. Kalau ingin menjalankan di root,
> gunakan `BASE_PATH=/ npm run dev`.

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run validate` | Validasi YAML, tema, link YouTube, dan duplikasi |
| `npm run check` | Cek tipe TypeScript dan file Astro |
| `npm test` | Unit test |
| `npm run build` | Validasi lalu build ke `dist/` |
| `npm run preview` | Preview hasil build |

## Menambah konten

Panduan lengkap ada di [`content/README.md`](content/README.md) dan di halaman
`/kontribusi/` setelah situs berjalan.

Ringkasnya:

1. Tambahkan atau edit file di `content/speakers/`.
2. Kelompokkan video di bawah tema yang terdaftar di `content/themes.yaml`.
3. Video tanpa tema dimasukkan ke `uncategorized`.
4. Ajukan Pull Request. Workflow `validate.yml` akan memeriksa format dan
   membangun situs.

Template: [`content/speakers/_template.yaml`](content/speakers/_template.yaml).

## Struktur proyek

```text
content/
  themes.yaml              daftar tema induk
  speakers/
    _template.yaml         template kontributor (tidak diproses)
    abdul-somad.yaml       satu file per penceramah
src/
  components/              kartu video, kartu tema, header, footer
  layouts/BaseLayout.astro metadata, tema, header/footer
  lib/
    schema.ts              skema Zod + parser link YouTube
    catalog-core.ts        penggabungan dan validasi silang konten
    catalog.ts             adapter Astro content collections
    format.ts              format tanggal, durasi, inisial
    paths.ts               helper base path GitHub Pages
  pages/                   beranda, ustadz, tema, tonton, koleksi, cari
  scripts/                 watchlist, progress pemutar, pencarian
  styles/global.css        design token dan seluruh tampilan
scripts/validate-content.ts validasi konten yang ramah untuk kontributor
public/                    aset statis, favicon, OG image
.github/workflows/         validasi PR dan deploy Pages
```

## Deploy ke GitHub Pages

1. Buat repositori publik di GitHub, lalu push proyek ini ke branch `main`.
2. Buka **Settings → Pages** di repositori.
3. Pada **Build and deployment → Source**, pilih **GitHub Actions**.
4. Push ke branch utama (`main` atau `master`). Workflow
   `Deploy ke GitHub Pages` akan berjalan otomatis.

Saat deploy lewat Actions, `PUBLIC_REPO_URL` diisi otomatis dari repositori,
jadi tautan GitHub di footer dan halaman kontribusi menunjuk ke repositori yang
benar. Untuk pengembangan lokal, fallback ada di
[`src/lib/site.ts`](src/lib/site.ts) dan bisa disesuaikan.

Untuk repositori biasa, situs tersedia di:

```text
https://USERNAME.github.io/NAMA-REPO/
```

Workflow otomatis memakai `BASE_PATH=/NAMA-REPO`. Kalau repositori bernama
`USERNAME.github.io`, base otomatis menjadi `/`.

### Domain sendiri

Atur dua **repository variables** di **Settings → Secrets and variables →
Actions → Variables**:

| Variable | Contoh |
| --- | --- |
| `SITE` | `https://mengkaji.example.com` |
| `BASE_PATH` | `/` |

Lalu atur domain di **Settings → Pages → Custom domain**. Jangan lupa
menambahkan file `CNAME` atau mengikuti petunjuk GitHub untuk verifikasi
domain.

## Keamanan dan privasi

- Tidak ada backend, login, atau pengumpulan data pengguna.
- Watchlist dan progress disimpan di `localStorage` dengan kunci
  `mengkaji:v1`.
- Video hanya di-embed dari `youtube-nocookie.com`; tidak diunggah ulang.
- Deskripsi konten dirender sebagai teks, bukan HTML.
- ID video divalidasi agar tidak bisa menyuntikkan URL sembarangan ke iframe.

## Lisensi dan konten

Kode situs dilisensikan MIT. Hak atas video tetap milik penceramah, channel
YouTube, dan pemiliknya masing-masing. Situs ini hanya menyematkan tautan
video. Jangan mengunggah ulang video ke repositori.
