# Panduan kontribusi

Terima kasih sudah ingin membantu. Panduan lengkap ada di
[`content/README.md`](content/README.md), dan versi yang lebih ramah ada di
halaman `/kontribusi/` setelah situs berjalan.

## Alur singkat

1. Fork repositori.
2. Salin `content/speakers/_template.yaml` menjadi
   `content/speakers/nama-penceramah.yaml`.
3. Isi data penceramah dan video. Kelompokkan video berdasarkan tema.
4. Kalau memakai tema baru, tambahkan dulu di `content/themes.yaml`.
5. Jalankan `npm ci && npm run validate` kalau mengembangkan secara lokal.
6. Ajukan Pull Request.

Video yang belum punya tema dapat diletakkan di daftar `uncategorized`.

## Yang perlu diperhatikan

- Satu video hanya boleh muncul sekali di seluruh situs.
- Gunakan link video YouTube, bukan playlist atau channel.
- Jangan mengunggah ulang video; situs hanya menyematkan video.
- Judul dan deskripsi ditulis wajar, tanpa clickbait.
- Nama file penceramah memakai huruf kecil, angka, dan tanda hubung.

Pemeriksaan otomatis akan memberi tahu kalau ada kolom yang salah. Pesan
errornya dibuat sederhana agar bisa diperbaiki tanpa membaca kode.
