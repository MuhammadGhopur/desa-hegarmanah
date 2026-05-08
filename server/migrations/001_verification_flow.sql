-- Migrasi: Alur verifikasi user (registrasi -> lengkapi profil + KTP -> pending -> verified/rejected)
-- Jalankan sekali pada database yang sudah ada. Jika kolom sudah ada, lewati baris yang error.

-- 1. Users: status verifikasi dan alasan penolakan
ALTER TABLE users
  ADD COLUMN verification_status ENUM('unverified','pending_verification','verified','rejected') NOT NULL DEFAULT 'unverified',
  ADD COLUMN verification_reason TEXT NULL;

-- 2. Email opsional (nullable)
ALTER TABLE users MODIFY COLUMN email VARCHAR(190) NULL;

-- 3. User_profiles: foto KTP (URL)
ALTER TABLE user_profiles ADD COLUMN foto_ktp VARCHAR(500) NULL;

-- 4. (Opsional) User yang sudah ada sebelum migrasi: set verified agar bisa pakai fitur surat
-- UPDATE users SET verification_status = 'verified';
