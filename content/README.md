# Panduan mengisi konten

Semua konten situs berasal dari folder ini. Tidak perlu menyentuh kode untuk
menambah penceramah atau video.

## Menambah video

1. Cari file penceramah di `content/speakers/`. Nama file adalah alamat
   halamannya, misalnya `abdul-somad.yaml` menjadi `/ustadz/abdul-somad`.
2. Tambahkan video di bawah tema yang sesuai.
3. Kalau videonya belum punya tema, letakkan di daftar `uncategorized`.
4. Kalau tema yang diinginkan belum ada, tambahkan dulu di `content/themes.yaml`
   pada Pull Request yang sama.
5. Ajukan Pull Request. Sistem akan memeriksa format YAML, link YouTube, dan
   duplikasi video.

## Menambah penceramah

1. Salin `content/speakers/_template.yaml`.
2. Ganti nama file menjadi slug penceramah, misalnya
   `ustadz-ahmad-fauzi.yaml`.
3. Isi kolom `name` dan video-videonya.
4. Ajukan Pull Request.

File yang diawali garis bawah (`_`) tidak ikut diproses, jadi template aman
dibiarkan di folder ini.

## Aturan singkat

- Nama file: huruf kecil, angka, dan tanda hubung. Contoh:
  `ustadzah-halimah-alaydrus.yaml`.
- Satu video hanya boleh muncul sekali di seluruh situs. Pilih satu tema
  utama; topik tambahan bisa ditulis di `tags`.
- Link YouTube harus berupa video, bukan playlist atau channel.
- Video tidak diunggah ulang. Situs hanya menyematkan video dari YouTube.
- Tanggal memakai `YYYY-MM-DD`, durasi memakai `MM:SS` atau `HH:MM:SS`.
- Tulis judul apa adanya, tanpa huruf kapital berlebihan atau clickbait.
- Jangan menambahkan HTML ke deskripsi. Tulis teks biasa.

## Tema yang tersedia

Lihat `content/themes.yaml`. Kunci tema (contoh `tauhid`) dipakai di file
penceramah. Kalau menambah tema baru, tentukan `name`, `order`, dan
`description` yang jelas.
