# InvoiceMatch Lab

InvoiceMatch Lab adalah aplikasi latihan rekonsiliasi invoice vendor dan alokasi pembayaran untuk mahasiswa akuntansi, accounts payable, dan treasury. Aplikasi membaca dua CSV, menampilkan selisih, dan mengekspor hasil pemeriksaan. Pemrosesan berjalan di browser.

[Buka demo online](https://valmdnif.github.io/invoicematch-lab/)

## Download dan jalankan

1. Buka halaman rilis dan unduh ZIP aplikasi di bagian **Assets**. [Unduh InvoiceMatch Lab](https://github.com/valmdnif/invoicematch-lab/releases/latest)
2. Ekstrak ZIP ke satu folder.

   | Sistem | Cara ekstrak |
   | --- | --- |
   | Windows | Klik kanan ZIP dan pilih **Extract All / Ekstrak Semua**. |
   | macOS | Klik dua kali ZIP di Finder. |
   | Linux | Buka ZIP di pengelola arsip, lalu pilih **Extract**. |

3. Buka folder hasil ekstrak, lalu klik dua kali `index.html`. Jika muncul pilihan aplikasi, pilih browser modern seperti Chrome, Edge, Firefox, atau Safari.

Folder hasil ekstrak sudah lengkap untuk menjalankan aplikasi secara offline. Simpan `index.html`, `styles.css`, `app.js`, dan `reconcile.js` di folder yang sama.

**English quick start.** Download the release ZIP, extract it, and open `index.html` in a modern browser. To customize the app, edit the extracted source files using the file guide below and refresh the browser.

## Coba contoh atau masukkan data sendiri

1. Klik **Muat data contoh** untuk melihat skenario pembayaran gabungan, pembayaran sebagian, lebih bayar, dan invoice duplikat. Ringkasan contoh menampilkan **7 baris invoice**, **2 cocok**, dan **3 alokasi dikecualikan**.
2. Untuk data sendiri, pilih **Unduh contoh invoice** dan **Unduh contoh pembayaran**. Buka kedua file di Excel, LibreOffice Calc, atau editor teks, lalu ganti baris data dan simpan sebagai CSV UTF-8. Pertahankan header kolomnya.
3. Pilih CSV yang sudah disiapkan di kedua kolom **Impor data**, lalu klik **Jalankan rekonsiliasi**.
4. Gunakan filter **Status** untuk meninjau hasil, lalu pilih **Unduh hasil CSV** untuk menyimpan laporan lengkap.

### Format data

Gunakan CSV UTF-8 dengan pemisah koma atau titik koma. Gunakan kode vendor yang konsisten pada kedua file dan simpan nominal dalam rupiah bulat positif tanpa pemisah ribuan. Urutan kolom bebas. Kolom tambahan diabaikan.

**Daftar invoice**

```csv
vendor,invoice_number,invoice_amount
ATLAS,INV-014,4250000
ATLAS,INV-015,1750000
```

**Alokasi pembayaran**

```csv
payment_reference,vendor,invoice_number,allocated_amount
TRF-001,ATLAS,INV-014,4250000
TRF-001,ATLAS,INV-015,1750000
```

Contoh ini menunjukkan transfer `TRF-001` senilai Rp6.000.000 untuk dua invoice. Catat satu alokasi per kombinasi referensi pembayaran, vendor, dan nomor invoice. Jika satu invoice dibayar dalam beberapa transfer, catat setiap transfer di baris tersendiri dengan referensinya masing-masing. Untuk memeriksa invoice tanpa pembayaran, datanya bisa memakai file pembayaran yang hanya berisi header.

### Cara baca hasil

- **Cocok** jika total alokasi sama dengan tagihan. **Kurang bayar** jika alokasi lebih rendah, **lebih bayar** jika lebih tinggi, dan **belum dibayar** jika belum ada alokasi yang cocok.
- **Invoice duplikat** jika kode vendor dan nomor invoice yang sama muncul beberapa kali di daftar invoice. Sistem mengecualikan seluruh pembayaran yang terkait agar alokasi tidak dihitung ganda.
- **Perlu ditinjau** jika invoice ditemukan tetapi ada baris pembayarannya yang dikecualikan, misalnya karena referensi pembayaran kosong atau alokasinya tercatat ganda. Jumlah dibayar menampilkan alokasi yang masih valid saja.
- **Alokasi yang dikecualikan** berisi baris pembayaran yang perlu diperiksa, termasuk nomor invoice kosong atau tidak ditemukan. Kolom baris data dihitung dari rekaman pertama setelah header, tanpa menghitung baris kosong.

Pencocokan memakai kode vendor dan nomor invoice. Spasi di awal dan akhir dibuang, lalu huruf besar dan kecil diperlakukan sama. Ekspor selalu mencakup seluruh invoice dan alokasi yang dikecualikan, termasuk saat filter tampilan aktif. Selisih positif berarti sisa tagihan dan selisih negatif berarti kelebihan bayar.

Contoh di aplikasi sepenuhnya fiktif. File yang dipilih diproses di browser. Rekonsiliasi membandingkan nilai yang dicatat dalam CSV. Untuk memastikan transfer benar-benar terjadi, cocokkan juga dengan mutasi bank atau bukti pembayaran. Gunakan nilai neto yang seharusnya dibayar jika transaksi punya potongan pajak atau penyesuaian.

## Gunakan dari terminal atau proyek Node.js

Pasang paket dari GitHub Releases di folder proyek. Versi ini memakai Node.js 22 atau lebih baru dan tidak memiliki dependensi npm tambahan.

```sh
npm install https://github.com/valmdnif/invoicematch-lab/releases/download/v1.1.0/valmdnif-invoicematch-lab-1.1.0.tgz
```

### Perintah terminal

Jalankan perintah berikut dari folder yang berisi kedua CSV. Gunakan nama file yang sesuai dan pilih nama hasil yang belum dipakai.

```sh
npm exec -- invoicematch invoices.csv payments.csv --output report.csv
```

Dari ZIP kode sumber, kamu bisa menjalankan perintah yang sama lewat `node cli.js invoices.csv payments.csv --output report.csv`. Jika opsi `--output` dilewati, CSV ditulis ke standard output supaya bisa diteruskan ke proses lain.

### API JavaScript

```js
const { readFileSync } = require("node:fs");
const { reconcile, reportCsv } = require("@valmdnif/invoicematch-lab");

const result = reconcile(
  readFileSync("invoices.csv", "utf8"),
  readFileSync("payments.csv", "utf8"),
);
console.log(result.rows[0]?.status);
console.log(reportCsv(result));
```

`reconcile(invoicesCsv, paymentsCsv)` menerima dua string CSV dan menghasilkan `{ rows, exceptions }`. Nilai uang dalam hasil memakai `BigInt` agar penjumlahan rupiah tetap presisi. Gunakan `reportCsv(result)` untuk mengekspor hasil lengkap. Input dengan header, kutipan, atau nominal yang tidak valid akan menghasilkan error.

## Cara edit aplikasinya

1. Buka **folder hasil ekstrak** di editor teks atau VS Code.
2. Pilih file sesuai bagian yang ingin kamu ubah.

   | Yang ingin diubah | File |
   | --- | --- |
   | Judul, teks instruksi, dan struktur halaman | [`index.html`](index.html) |
   | Warna, ukuran, dan tata letak | [`styles.css`](styles.css) |
   | Tombol, label status, tampilan tabel, dan pengunduhan | [`app.js`](app.js) |
   | Data contoh, format CSV, dan aturan pencocokan | [`reconcile.js`](reconcile.js) |
   | Pengujian atas aturan pencocokan | [`reconcile.test.js`](reconcile.test.js) |

3. Simpan file, muat ulang `index.html` di browser, lalu klik **Muat data contoh** untuk mengecek perubahan.

Untuk mencoba perubahan pertama, ubah judul di elemen `<h1>` dalam `index.html`. Kalau ingin mengganti warna utama, edit nilai `--forest` pada awal `styles.css`.

### Tes aturan rekonsiliasi

Buka terminal di folder aplikasi dan jalankan perintah berikut dengan Node.js 22 atau yang lebih baru.

```sh
npm test
```

## Kontribusi

Kalau kamu punya contoh rekonsiliasi yang belum tercakup, masukan penggunaan di kelas, atau contoh proyek yang memakai paket ini, ikuti [panduan kontribusi](CONTRIBUTING.md).

Proyek ini menggunakan [lisensi MIT](LICENSE).
