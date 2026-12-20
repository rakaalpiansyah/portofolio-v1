# Performa dan aksesibilitas mobile di v3

Pengujian lokal pada 20 Desember 2026 membandingkan build produksi commit `5bc315c` dengan perubahan di `v3`. Keduanya berjalan di Vite Preview pada mesin Windows yang sama. Lighthouse 13.8.0 memakai Chrome 159 headless, profil mobile bawaan 412 × 823, DPR 1,75 dan simulasi jaringan serta CPU bawaan. Pengukuran dilakukan bergantian tanpa menjalankan tes UI bersamaan.

## Hasil standar

| Metrik | Sebelum | Sesudah |
| --- | ---: | ---: |
| Performa, tiga pengukuran | 53, 54, 54 | 92, 92, 91 |
| Aksesibilitas | 96 | 100 |
| Praktik terbaik | 100 | 100 |
| SEO | 100 | 100 |
| Median FCP, konten pertama tampil | 0,90 dtk | 0,75 dtk |
| Median LCP, elemen terbesar yang tercatat | 7,14 dtk | 2,21 dtk |
| Median TBT, waktu pemblokiran interaksi | 929 ms | 310 ms |
| Median CLS, pergeseran tata letak | 0 | 0 |

**Batas pengukuran**. Pada build baru, rekaman performa standar berhenti ketika ada 437 elemen di halaman. Lighthouse mencatat sprite Mini Raka sebagai LCP. Pengukuran awal mencakup 1.723 elemen dan mencatat paragraf utama. Perbandingan ini mencerminkan apa yang terukur selama pemuatan awal. Angka 2,21 detik tidak mengukur kapan seluruh halaman siap.

Satu pengujian tambahan memakai `--pause-after-load-ms=4600` agar rekaman mencakup React dan bagian hingga footer. Hasilnya 1.735 elemen, performa **83**, aksesibilitas **100**, praktik terbaik **100** dan SEO **100**. LCP kembali berupa paragraf utama pada 3,49 detik, TBT 352 ms dan CLS 0,003. Skor 90 belum tercapai pada pengukuran yang lebih panjang. Situs produksi belum diperbarui atau diuji dengan perubahan ini.

## Perubahan dan verifikasi

1. Build membuat HTML untuk layar pertama dan bagian Tentang dalam bahasa Indonesia serta Inggris. Animasi awal berjalan melalui Web Animations API. Di HP, React mulai dimuat setelah animasi masuk atau segera ketika ada interaksi. Kunjungan berulang dalam sesi yang sama, tautan berjangkar, desktop dan mode pengurangan gerak langsung memuat aplikasi.
2. Mini Raka memakai delapan frame awal dari sprite yang sama. File awal HP berukuran 103.176 byte. Sprite utama 709.542 byte tetap diunduh untuk gerakan selanjutnya. Jika sprite diperbarui, potong delapan sel pertama pada baris pertama dari masing-masing atlas 18 × 12. Simpan potongan WebP lossless dengan akhiran `-idle.webp`.
3. Animasi di bagian bawah disiapkan saat mendekati layar. Nama aksesibel mengikuti teks tautan yang terlihat dan formulir tertutup langsung memakai `inert`. Pengujian mencakup ketukan menu saat unduhan ditahan, fokus keyboard, navigasi, perubahan bahasa, pratinjau proyek, gerak karakter dan mode pengurangan gerak.
4. Perbandingan tata letak pada 390 × 844 dan 1440 × 900 menunjukkan posisi dan tinggi bagian yang sama. Tinggi dokumen tetap 17.684 dan 15.064 piksel. Pengujian memakai Chrome desktop dengan emulasi mobile. Belum ada pengujian perangkat fisik atau verifikasi setiap frame di semua browser.

## Cara mengulang

Jalankan `npm run build` lalu `npm run preview -- --host 127.0.0.1 --port 4173`. Di terminal terpisah, gunakan Chrome dan Playwright yang dapat diakses dari Node. Jalankan Lighthouse tiga kali untuk mengambil median. Tambahkan `--pause-after-load-ms=4600` untuk memeriksa pemuatan lanjutan.

```powershell
node tests/first-paint.cjs http://127.0.0.1:4173
npx lighthouse@13.8.0 http://127.0.0.1:4173 --chrome-flags="--headless=new" --only-categories=performance,accessibility,seo,best-practices --output=json --output-path=./mobile.json
```
