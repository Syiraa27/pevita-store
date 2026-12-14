# Pevita Store (`store.pevitaworkspace.my.id`)

Website storefront resmi untuk penyewaan aplikasi **Pevita Workspace**, **Script GG**, serta **Top Up Token, Coin, Skin & Voucher**.

## Cara Edit Konten & Gambar

1. **Kontak Admin, Rekening, & QRIS:**
   Edit file `src/config/store.ts` (`whatsappNumber`, `telegramUsername`, dan `qrisImage`).
2. **Tambah / Edit Produk & Harga:**
   Edit file `src/data/products.ts` (paket/nominal, harga, deskripsi, dan form akun tujuan).
3. **Ganti Gambar Item (Token, Coin, Skin, Script, App):**
   Simpan file gambar `.webp` / `.png` / `.svg` ke folder `public/images/`:
   - `public/images/workspace/` — preview paket sewa Pevita Workspace
   - `public/images/scripts/` — icon/thumbnail Script GG
   - `public/images/items/` — gambar token, coin, gems, skin, dan voucher
   - `public/images/qris/` — gambar QRIS pembayaran asli

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

*(Jika menjalankan di shared storage Android `/storage/emulated/0`, gunakan `npm install --no-bin-links --ignore-scripts`.)*

## Build & Deploy

```bash
npm run build
```

Hasil build statis berada di folder `dist/`.
- **Cloudflare Pages (Recommended):** Hubungkan repo ini di Cloudflare Pages → Build command `npm run build` → Build output directory `dist` → Custom domain `store.pevitaworkspace.my.id`.
- **GitHub Pages:** Aktifkan **Settings → Pages → GitHub Actions** pada repo ini (atau deploy folder `dist/`).
