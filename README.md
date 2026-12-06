# InvoiceMatch Lab

InvoiceMatch Lab is a browser-based practice tool for reconciling vendor invoices with payment allocations. It is designed for accounting students and anyone learning accounts payable or treasury workflows.

## Cara mencoba

1. Buka `index.html` di browser. Proyek ini tidak membutuhkan instalasi atau server.
2. Klik **Muat data contoh** untuk melihat kasus pembayaran gabungan, kurang bayar, lebih bayar, invoice duplikat, dan referensi yang tidak ditemukan.
3. Untuk memakai data sendiri, pilih dua file CSV di bagian **Impor data**. Gunakan tombol unduh contoh jika perlu templat.
4. Klik **Jalankan rekonsiliasi**. Filter status untuk meninjau invoice, lalu unduh hasil sebagai CSV.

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

## Development

There are no package dependencies. Run the reconciliation tests with Node.js 20 or later.

```sh
node --test reconcile.test.js
```

The project is available under the [MIT License](LICENSE).
