# OpsDesk — IT Asset & Helpdesk

![HTML](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JavaScript-orange)
![No backend](https://img.shields.io/badge/backend-none-lightgrey)

**Live demo:** https://fadlirc676.github.io/it-asset-helpdesk/

Aplikasi web ringan untuk tim TI kecil–menengah. Satu tempat untuk mencatat **aset TI** (laptop, server, perangkat jaringan, lisensi) dan mengelola **tiket helpdesk** dengan pemantauan **SLA** sesuai ITIL 4.

## Masalah yang diselesaikan

Di banyak kantor, inventaris disimpan di spreadsheet, tiket datang lewat WhatsApp, dan tidak ada yang tahu apakah SLA terpenuhi. Akibatnya:

- garansi perangkat habis tanpa disadari,
- tiket kritis tertimbun di antara permintaan rutin,
- manajemen tidak punya angka MTTR dan kepatuhan SLA untuk evaluasi tim.

## Fitur

| Area | Fitur |
|---|---|
| Dashboard | KPI: tiket terbuka, P1 aktif, tiket lewat SLA, % kepatuhan SLA, MTTR, nilai aset aktif. Daftar tiket yang hampir atau sudah lewat SLA. Aset yang garansinya habis dalam ≤ 90 hari |
| Tiket | Prioritas P1–P4, kategori, teknisi, alur status Open → In Progress → Resolved, status SLA otomatis, filter dan pencarian |
| Aset | Tag aset, tipe, pengguna, status (In Use / In Stock / Repair / Retired), garansi, harga, jumlah tiket per aset |
| SLA | Matriks prioritas: target respon pertama dan target penyelesaian |
| Ekspor | CSV tiket untuk laporan bulanan |

## Kebijakan SLA (default)

| Prioritas | Respon | Selesai |
|---|---|---|
| P1 Kritis | 15 menit | 4 jam |
| P2 Tinggi | 1 jam | 8 jam |
| P3 Sedang | 4 jam | 24 jam |
| P4 Rendah | 8 jam | 72 jam |

## Rumus KPI

- **MTTR** = rata-rata (waktu resolved − waktu dibuat) untuk tiket berstatus Resolved
- **Kepatuhan SLA** = tiket resolved dalam target ÷ total tiket resolved
- **Status SLA tiket terbuka:** *Aman* bila waktu terpakai < 75% target, *Hampir habis* bila 75–100%, *Lewat SLA* bila > 100%

## Arsitektur

Sengaja dibuat **tanpa backend dan tanpa dependensi** supaya bisa langsung dipakai di GitHub Pages. Data disimpan di `localStorage` browser.

```
index.html   → struktur 4 tampilan + 2 form dialog
styles.css   → tema gelap, responsif
app.js       → state, perhitungan SLA/KPI, render, ekspor CSV
```

**Roadmap ke produksi:** backend (Supabase/PostgreSQL), login SSO dengan peran (requester / teknisi / manager), notifikasi email atau Telegram saat tiket mendekati SLA, dan lampiran foto.

## Menjalankan

Buka `index.html` di browser, atau aktifkan GitHub Pages (Settings → Pages → branch `main`).

## Lisensi

MIT
