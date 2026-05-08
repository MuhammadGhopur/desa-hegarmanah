-- Tambahan untuk Surat Keterangan Usaha (SKU): jenis dan lama usaha
ALTER TABLE surat_pengajuan
  ADD COLUMN jenis_usaha VARCHAR(200) NULL AFTER keperluan,
  ADD COLUMN lama_usaha VARCHAR(120) NULL AFTER jenis_usaha;
