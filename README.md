# Web Kelompok 3 KKN Lebakgede

Portal edukasi dan koordinasi Kelompok 3 KKN Kelurahan Lebakgede (cakupan RW 08, RW 09, RW 10, dan RW 11), dibangun menggunakan Next.js (App Router, static export) dan React dengan memadukan latar animasi piksel dari `pixelated-background-animated` serta tata letak dan tipografi dari `evasion-ecommerce-template`.

## Struktur Tim

- Ketua: Revan (merangkap Penanggung Jawab RW 09)
- Wakil Ketua: Abdul (merangkap Penanggung Jawab RW 10)
- Penanggung Jawab RW 08: Akmal
- Penanggung Jawab RW 11: Gio
- Sekretaris: Peka dan Khansa
- Bendahara: Najwa dan Ken
- PDD (Publikasi, Dekorasi, dan Dokumentasi): Reza
- Humas (Hubungan Masyarakat): Ibrahim dan Ikram

## Integrasi Google Drive

Folder Google Drive utama berada di `KEBUTUHAN KKN KEL 3` dengan dua subfolder:

- `JADWAL KELAS`
- `DOKUMENTASI`

Daftar berkas statis dibaca dari `public/drive-manifest.json`. Saat berkas baru diunggah ke Google Drive, perbarui daftar `items` pada `public/drive-manifest.json` lalu push ke branch `main` agar GitHub Pages otomatis melakukan build ulang.

## Pengembangan Lokal

```bash
npm install
npm run dev
```

## Build Statis dan Deploy GitHub Pages

Workflow otomatis berada di `.github/workflows/deploy.yml` dan berjalan setiap kali ada push ke branch `main`, dengan `NEXT_PUBLIC_BASE_PATH=/webkknlegakgede`.

```bash
NEXT_PUBLIC_BASE_PATH=/webkknlegakgede npm run build
```
