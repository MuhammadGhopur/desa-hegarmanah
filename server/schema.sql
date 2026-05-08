-- Buat database terlebih dahulu (opsional)
-- CREATE DATABASE desa_hegarmanah CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE desa_hegarmanah;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nik VARCHAR(16) NOT NULL,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(190) NULL,
  no_hp VARCHAR(30) NULL,
  foto_profil VARCHAR(500) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  verification_status ENUM('unverified','pending_verification','verified','rejected') NOT NULL DEFAULT 'unverified',
  verification_reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_users_nik (nik),
  UNIQUE KEY uniq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id BIGINT UNSIGNED NOT NULL,
  kk VARCHAR(30) NOT NULL,
  tempat_lahir VARCHAR(100) NOT NULL,
  tanggal_lahir DATE NOT NULL,
  jenis_kelamin ENUM('Laki-laki','Perempuan') NOT NULL,
  agama VARCHAR(50) NOT NULL,
  status_perkawinan VARCHAR(50) NOT NULL,
  pekerjaan VARCHAR(100) NOT NULL,
  alamat TEXT NOT NULL,
  rt VARCHAR(5) NOT NULL,
  rw VARCHAR(5) NOT NULL,
  dusun VARCHAR(50) NOT NULL,
  hp VARCHAR(30) NOT NULL,
  email VARCHAR(190) NULL,
  foto_ktp VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_user_profiles_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel untuk pengajuan surat
CREATE TABLE IF NOT EXISTS surat_pengajuan (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  nomor_pengajuan VARCHAR(50) NOT NULL,
  jenis_surat VARCHAR(100) NOT NULL,
  keperluan TEXT NOT NULL,
  jenis_usaha VARCHAR(200) NULL,
  lama_usaha VARCHAR(120) NULL,
  lahir_hari VARCHAR(30) NULL,
  lahir_tanggal DATE NULL,
  lahir_di VARCHAR(255) NULL,
  lahir_nama_anak VARCHAR(120) NULL,
  lahir_jenis_kelamin_anak VARCHAR(20) NULL,
  lahir_nama_ibu VARCHAR(120) NULL,
  lahir_umur_ibu VARCHAR(40) NULL,
  lahir_pekerjaan_ibu VARCHAR(100) NULL,
  lahir_alamat TEXT NULL,
  lahir_nama_ayah VARCHAR(120) NULL,
  lahir_umur_ayah VARCHAR(40) NULL,
  lahir_pekerjaan_ayah VARCHAR(100) NULL,
  mati_nama_jenazah VARCHAR(120) NULL,
  mati_tempat_lahir VARCHAR(120) NULL,
  mati_tanggal_lahir DATE NULL,
  mati_jenis_kelamin VARCHAR(20) NULL,
  mati_pekerjaan VARCHAR(100) NULL,
  mati_alamat_jenazah TEXT NULL,
  mati_agama VARCHAR(50) NULL,
  mati_hari_kematian VARCHAR(40) NULL,
  mati_tanggal_kematian DATE NULL,
  mati_jam_kematian VARCHAR(40) NULL,
  mati_sebab VARCHAR(255) NULL,
  mati_tempat_kematian VARCHAR(255) NULL,
  dokumen_ktp VARCHAR(255) NULL,
  dokumen_kk VARCHAR(255) NULL,
  status ENUM('menunggu_verifikasi','menunggu_approval','disetujui','ditolak','revisi') NOT NULL DEFAULT 'menunggu_verifikasi',
  catatan_admin TEXT NULL,
  catatan_kades TEXT NULL,
  tanggal_verifikasi DATETIME NULL,
  tanggal_approval DATETIME NULL,
  approved_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_surat_nomor (nomor_pengajuan),
  CONSTRAINT fk_surat_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_surat_approved_by
    FOREIGN KEY (approved_by) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel untuk tracking status pengajuan
CREATE TABLE IF NOT EXISTS surat_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  surat_id BIGINT UNSIGNED NOT NULL,
  status_lama VARCHAR(50) NULL,
  status_baru VARCHAR(50) NOT NULL,
  catatan TEXT NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_status_surat
    FOREIGN KEY (surat_id) REFERENCES surat_pengajuan(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_status_user
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel untuk konten halaman (profil desa, dsb)
CREATE TABLE IF NOT EXISTS pages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(100) NOT NULL,
  title VARCHAR(200) NOT NULL,
  content MEDIUMTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_pages_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Profil Desa (singleton id=1) untuk menyimpan data terstruktur halaman profil desa
CREATE TABLE IF NOT EXISTS desa_profile (
  id TINYINT UNSIGNED NOT NULL,
  sejarah_title VARCHAR(200) NOT NULL DEFAULT 'Legenda (Sasakala)',
  sejarah_html MEDIUMTEXT NOT NULL,
  sejarah_quote VARCHAR(255) NULL,
  sejarah_quote_meaning VARCHAR(255) NULL,
  sejarah_foto_url VARCHAR(500) NULL,

  -- Perangkat desa disimpan sebagai JSON string (array of objects)
  perangkat_json MEDIUMTEXT NOT NULL,

  -- Prestasi disimpan sebagai JSON string (array of objects)
  prestasi_json MEDIUMTEXT NOT NULL,

  -- Keadaan sosial penduduk disimpan sebagai JSON string (object)
  sosial_json MEDIUMTEXT NOT NULL,

  -- Sejarah pembangunan (timeline) disimpan sebagai JSON string (array of objects)
  pembangunan_json MEDIUMTEXT NOT NULL,

  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Visi & Misi (singleton id=1) untuk halaman visi-misi
CREATE TABLE IF NOT EXISTS visi_misi (
  id TINYINT UNSIGNED NOT NULL,
  visi MEDIUMTEXT NOT NULL,
  misi_json MEDIUMTEXT NOT NULL,
  tujuan_json MEDIUMTEXT NOT NULL,
  sasaran_json MEDIUMTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Profil Kepala Desa (singleton id=1) untuk halaman publik dan panel admin
CREATE TABLE IF NOT EXISTS kepala_desa_profile (
  id TINYINT UNSIGNED NOT NULL,
  nama VARCHAR(120) NOT NULL,
  periode VARCHAR(80) NOT NULL,
  sambutan_html MEDIUMTEXT NOT NULL,
  foto_url VARCHAR(800) NULL,
  tempat_lahir VARCHAR(120) NULL,
  tanggal_lahir VARCHAR(30) NULL,
  pendidikan_terakhir VARCHAR(120) NULL,
  motto VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Profil Lembaga (BPD/PKK/Posyandu/RT-RW/Karang Taruna/BUMDes)
CREATE TABLE IF NOT EXISTS lembaga_profiles (
  slug VARCHAR(60) NOT NULL,
  nama VARCHAR(200) NOT NULL,
  deskripsi VARCHAR(500) NOT NULL,
  profil TEXT NOT NULL,
  tujuan_peran_json MEDIUMTEXT NOT NULL,
  struktur_ketua VARCHAR(120) NOT NULL,
  struktur_anggota_json MEDIUMTEXT NOT NULL,
  tugas_fungsi_json MEDIUMTEXT NOT NULL,
  kegiatan_json MEDIUMTEXT NOT NULL,
  kontak_alamat VARCHAR(255) NOT NULL,
  kontak_wa VARCHAR(40) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (slug),
  KEY idx_lembaga_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data Penduduk (singleton id=1) untuk halaman statistik/data penduduk
CREATE TABLE IF NOT EXISTS data_penduduk (
  id TINYINT UNSIGNED NOT NULL,
  data_json MEDIUMTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data Kesehatan (singleton id=1) untuk halaman statistik/data kesehatan
CREATE TABLE IF NOT EXISTS data_kesehatan (
  id TINYINT UNSIGNED NOT NULL,
  data_json MEDIUMTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data Pendidikan (singleton id=1) untuk halaman statistik/data pendidikan
CREATE TABLE IF NOT EXISTS data_pendidikan (
  id TINYINT UNSIGNED NOT NULL,
  data_json MEDIUMTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data Masjid (singleton id=1) untuk halaman statistik/data masjid
CREATE TABLE IF NOT EXISTS data_masjid (
  id TINYINT UNSIGNED NOT NULL,
  data_json MEDIUMTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Galeri (CRUD) untuk halaman publik galeri dokumentasi desa
CREATE TABLE IF NOT EXISTS gallery_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL,
  image_url VARCHAR(800) NOT NULL,
  location VARCHAR(120) NULL,
  taken_at DATE NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_gallery_published_sort (is_published, sort_order, taken_at),
  KEY idx_gallery_category (category),
  KEY idx_gallery_taken_at (taken_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Agenda Desa (CRUD) untuk agenda kegiatan desa
CREATE TABLE IF NOT EXISTS agenda_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  agenda_date DATE NOT NULL,
  location VARCHAR(120) NULL,
  description TEXT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_agenda_published_sort (is_published, sort_order, agenda_date),
  KEY idx_agenda_date (agenda_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Berita (CRUD) untuk halaman publik berita & informasi
CREATE TABLE IF NOT EXISTS news_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  image_url VARCHAR(800) NULL,
  published_at DATE NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_news_published_sort (is_published, sort_order, published_at),
  KEY idx_news_category (category),
  KEY idx_news_published_at (published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- (Opsional) seed admin/kades:
-- Password hash diisi dari API register atau generate dengan bcrypt.
-- UPDATE users SET role='admin' WHERE email='admin@hegarmanah.desa.id';
-- UPDATE users SET role='kades' WHERE email='kades@hegarmanah.desa.id';


