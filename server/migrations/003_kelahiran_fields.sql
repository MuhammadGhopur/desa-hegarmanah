-- Data tambahan untuk Surat Keterangan Lahir (narasi kelahiran anak)
ALTER TABLE surat_pengajuan
  ADD COLUMN lahir_hari VARCHAR(30) NULL AFTER lama_usaha,
  ADD COLUMN lahir_tanggal DATE NULL AFTER lahir_hari,
  ADD COLUMN lahir_di VARCHAR(255) NULL AFTER lahir_tanggal,
  ADD COLUMN lahir_nama_anak VARCHAR(120) NULL AFTER lahir_di,
  ADD COLUMN lahir_nama_ibu VARCHAR(120) NULL AFTER lahir_nama_anak,
  ADD COLUMN lahir_umur_ibu VARCHAR(40) NULL AFTER lahir_nama_ibu,
  ADD COLUMN lahir_pekerjaan_ibu VARCHAR(100) NULL AFTER lahir_umur_ibu,
  ADD COLUMN lahir_alamat TEXT NULL AFTER lahir_pekerjaan_ibu,
  ADD COLUMN lahir_nama_ayah VARCHAR(120) NULL AFTER lahir_alamat,
  ADD COLUMN lahir_umur_ayah VARCHAR(40) NULL AFTER lahir_nama_ayah,
  ADD COLUMN lahir_pekerjaan_ayah VARCHAR(100) NULL AFTER lahir_umur_ayah;
