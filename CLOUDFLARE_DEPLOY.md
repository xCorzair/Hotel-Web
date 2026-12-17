# Deploy HotelTalk ke Cloudflare

Website **HotelTalk** sudah dikonfigurasi untuk berjalan penuh di **Cloudflare** (SPA statis tanpa server backend, progres tersimpan di `localStorage` browser pengguna).

File konfigurasi yang sudah disiapkan:
- `wrangler.jsonc` — konfigurasi **Cloudflare Workers (Static Assets)** dengan `not_found_handling: "single-page-application"` ke folder `./dist`.
- `public/_redirects` — fallback routing SPA (`/* /index.html 200`) untuk **Cloudflare Pages**.
- `public/_headers` — header keamanan & cache aset statis (`/assets/*`).

---

## Opsi 1: Deploy Otomatis via GitHub + Dashboard Cloudflare (Direkomendasikan)

1. Push proyek ini ke repository GitHub Anda.
2. Masuk ke **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Import a repository**.
3. Pilih repository GitHub proyek ini, lalu gunakan pengaturan berikut:
   - **Framework preset**: `Vite` (atau `None`)
   - **Build command**: `npm run build`
   - **Deploy command** *(jika menggunakan Workers Builds)*: `npx wrangler deploy`
   - **Build output directory** *(jika memilih Pages)*: `dist`
4. Klik **Save and Deploy**. Website Anda akan langsung aktif dengan subdomain `*.workers.dev` atau `*.pages.dev`.

---

## Opsi 2: Deploy Langsung dari Terminal (Wrangler CLI)

Pastikan Node.js sudah terpasang di komputer Anda, lalu jalankan:

```bash
npm install
npx wrangler login
```

Setelah login ke akun Cloudflare di browser:
- **Via Cloudflare Workers (Static Assets)**:
  ```bash
  npm run deploy:cloudflare
  ```
- **Via Cloudflare Pages**:
  ```bash
  npm run deploy:pages
  ```

---

## Menghubungkan Domain Sendiri (Custom Domain)

1. Buka project Anda di **Cloudflare Dashboard** → tab **Settings** → **Domains & Routes** (Workers) atau **Custom domains** (Pages).
2. Klik **Add** dan masukkan nama domain Anda (misalnya `hoteltalk.domainanda.com`).
3. Cloudflare akan otomatis menambahkan DNS record dan sertifikat SSL/HTTPS gratis.
