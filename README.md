# Jadwal Shift → Google Calendar

Aplikasi web lokal untuk:
1. Upload jadwal Excel (sheet "SCHEDULE" seperti contoh Anda).
2. Filter berdasarkan nama yang dipilih.
3. Kirim tanggal shift terpilih ke Google Calendar pribadi Anda sebagai event.
4. Dilindungi kode akses, dan mendukung file Excel yang dipassword.

**Aplikasi ini berjalan 100% lokal di laptop Anda.** Tidak perlu deploy ke
Vercel — cukup jalankan `npm run dev` dan buka di browser. Bagian
"Deploy ke Vercel (opsional)" di bawah hanya jika suatu saat Anda ingin
mengaksesnya dari luar jaringan lokal.

---

## 1. Persiapan

Pastikan **Node.js versi 18 ke atas** sudah terinstall di laptop Anda.
Cek dengan:

```bash
node -v
```

Kalau belum ada, download di https://nodejs.org (pilih versi LTS).

---

## 2. Install & jalankan

Buka terminal di folder project ini, lalu:

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Buka browser ke **http://localhost:3000**

- Kode akses default: **612002**
  (bisa diganti di `.env.local`, variabel `NEXT_PUBLIC_ACCESS_CODE`)
- Setiap kali server di-restart, kode akses perlu dimasukkan lagi kalau
  browser di-refresh (tersimpan sementara di sessionStorage tab tsb).

Di titik ini, upload & filter jadwal Excel sudah bisa langsung dipakai.
Untuk fitur "Kirim ke Google Calendar", lanjut ke langkah 3.

---

## 3. Setup Google Calendar (wajib untuk fitur kirim ke kalender)

Google mewajibkan setiap aplikasi punya "Client ID" sendiri untuk bisa minta
izin akses Google Calendar Anda. Ini gratis dan hanya perlu dibuat sekali.

1. Buka https://console.cloud.google.com/
2. Buat project baru (atau pakai project yang sudah ada).
3. Buka menu **APIs & Services → Library**, cari **Google Calendar API**,
   klik **Enable**.
4. Buka **APIs & Services → OAuth consent screen**:
   - User Type: **External** (kalau akun pribadi biasa) → Create.
   - Isi nama app bebas (mis. "Jadwal Shift Pribadi"), email Anda di kolom
     yang wajib diisi, lalu Save/Continue sampai selesai.
   - Di bagian **Test users**, tambahkan alamat email Google Anda sendiri
     (karena app belum "published", hanya test user yang boleh login).
5. Buka **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins → tambahkan: `http://localhost:3000`
   - Klik **Create**, lalu copy **Client ID** yang muncul
     (bentuknya seperti `xxxxxxxx.apps.googleusercontent.com`).
6. Buka file `.env.local` di project ini, isi:

```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
```

7. Restart server (`Ctrl+C` lalu `npm run dev` lagi).

Sekarang tombol **"Hubungkan Google Calendar"** di web akan memunculkan
popup login Google standar, minta izin akses Calendar, lalu event bisa
dikirim ke kalender **primary** akun Google yang Anda login.

> Catatan: karena app masih dalam mode "Testing" (belum di-submit untuk
> verifikasi Google), hanya email yang didaftarkan sebagai **Test user**
> di langkah 4 yang bisa login. Ini cukup untuk pemakaian pribadi.
> Token akses hanya berlaku sementara di sesi browser Anda — tidak
> disimpan di server manapun.

---

## 4. Cara pakai aplikasi

1. Masukkan kode akses (612002).
2. Upload file Excel jadwal (`.xlsx`). Kalau file dipassword, akan muncul
   pop-up untuk memasukkan password Excel-nya.
3. Cari & pilih nama Anda dari daftar.
4. Akan muncul daftar tanggal beserta shift (contoh: "PEMOL 09 TR FRT").
   - Shift kerja otomatis tercentang.
   - Status non-shift (OFF, CUTI, EVENT, CM, dll) otomatis **tidak**
     tercentang, tapi bisa dicentang manual kalau tetap ingin dikirim
     sebagai event all-day.
5. Klik **"Hubungkan Google Calendar"**, login & izinkan akses.
6. Klik **"Kirim ke Google Calendar"**. Setiap tanggal terpilih akan
   dibuat sebagai event **all-day**, dengan:
   - Judul = teks shift apa adanya (mis. "PEMOL 09 TR FRT")
   - Reminder popup pukul **18:00 pada hari sebelumnya**
7. Progress & hasil pengiriman (berhasil/gagal per tanggal) ditampilkan
   di bawah tombol.

---

## 5. Format Excel yang didukung

Sheet bernama **"SCHEDULE"** dengan struktur:
- Baris header berisi kolom `NO, GDR, RLG, NAMA, AS, K/P, SITE`, lalu
  kolom-kolom tanggal (format tanggal Excel asli, bukan teks).
- Baris-baris di bawahnya berisi data per pegawai, satu baris = satu
  pegawai, tiap kolom tanggal berisi kode shift atau status
  (OFF/CUTI/EVENT/dst).

Kalau struktur sheet berbeda jauh dari ini, aplikasi akan menampilkan
pesan error yang menjelaskan bagian mana yang tidak cocok.

---

## 6. Deploy ke Vercel (opsional, tidak wajib)

Kalau nanti ingin akses dari luar laptop Anda:

```bash
npm install -g vercel
vercel
```

Lalu di dashboard Vercel, buka **Settings → Environment Variables**,
tambahkan `NEXT_PUBLIC_GOOGLE_CLIENT_ID` dan `NEXT_PUBLIC_ACCESS_CODE`
dengan nilai yang sama seperti di `.env.local`.

Jangan lupa juga tambahkan domain Vercel Anda (mis.
`https://nama-app.vercel.app`) ke **Authorized JavaScript origins** di
Google Cloud Console (langkah 3.5 di atas), supaya login Google Calendar
tetap berfungsi di domain baru tsb.

---

## 7. Keamanan & privasi

- Kode akses "612002" adalah proteksi ringan di sisi browser, bukan
  otentikasi tingkat production. Cukup untuk mencegah orang lain yang
  kebetulan membuka laptop/link Anda, tapi jangan jadikan satu-satunya
  lapisan keamanan kalau nanti di-deploy publik.
- File Excel diproses di server lokal Anda sendiri (API route Next.js
  yang jalan di `localhost`), tidak dikirim ke pihak ketiga manapun.
- Token akses Google Calendar hanya tersimpan sementara di memori
  browser (tidak ditulis ke disk), dan otomatis hilang saat tab ditutup.
