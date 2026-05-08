-- Jenis kelamin anak (Laki-laki / Perempuan) untuk Surat Keterangan Lahir
ALTER TABLE surat_pengajuan
  ADD COLUMN lahir_jenis_kelamin_anak VARCHAR(20) NULL AFTER lahir_nama_anak;
