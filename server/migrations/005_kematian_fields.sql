-- Surat Keterangan Kematian: data jenazah & keterangan meninggal
ALTER TABLE surat_pengajuan
  ADD COLUMN mati_nama_jenazah VARCHAR(120) NULL AFTER lahir_pekerjaan_ayah,
  ADD COLUMN mati_tempat_lahir VARCHAR(120) NULL AFTER mati_nama_jenazah,
  ADD COLUMN mati_tanggal_lahir DATE NULL AFTER mati_tempat_lahir,
  ADD COLUMN mati_jenis_kelamin VARCHAR(20) NULL AFTER mati_tanggal_lahir,
  ADD COLUMN mati_pekerjaan VARCHAR(100) NULL AFTER mati_jenis_kelamin,
  ADD COLUMN mati_alamat_jenazah TEXT NULL AFTER mati_pekerjaan,
  ADD COLUMN mati_agama VARCHAR(50) NULL AFTER mati_alamat_jenazah,
  ADD COLUMN mati_hari_kematian VARCHAR(40) NULL AFTER mati_agama,
  ADD COLUMN mati_tanggal_kematian DATE NULL AFTER mati_hari_kematian,
  ADD COLUMN mati_jam_kematian VARCHAR(40) NULL AFTER mati_tanggal_kematian,
  ADD COLUMN mati_sebab VARCHAR(255) NULL AFTER mati_jam_kematian,
  ADD COLUMN mati_tempat_kematian VARCHAR(255) NULL AFTER mati_sebab;
