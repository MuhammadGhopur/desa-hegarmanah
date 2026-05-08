## Server (Auth) - Express + MySQL

### 1) Install

```bash
cd D:\REACT\desa-hegarmanah-web\server
npm install
```

### 2) Konfigurasi

- Copy `server/env.example` menjadi `server/.env` (buat file `.env` manual).
- Isi nilai DB sesuai MySQL Anda.

### 3) Buat tabel

Jalankan SQL ini di database MySQL Anda:

- File: `server/schema.sql`

### 4) Jalankan server

```bash
cd D:\REACT\desa-hegarmanah-web\server
npm run dev
```

Server akan listen di `http://localhost:5000`.

### Endpoint

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (butuh header `Authorization: Bearer <token>`)


