import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOADS_ROOT = path.join(__dirname, '../../uploads')
const LOGO_PATH = path.join(UPLOADS_ROOT, 'desa-profile/logo-desa.png')
const CAP_ASSET_DIR = path.join(UPLOADS_ROOT, 'cap')
const LEGACY_SURAT_ASSET_DIR = path.join(UPLOADS_ROOT, 'surat')
const TTD_IMAGE_PATH = pickFirstExisting([
  path.join(CAP_ASSET_DIR, 'tanda-tangan.png'),
  path.join(CAP_ASSET_DIR, 'tanda-tangan.jpg'),
  path.join(CAP_ASSET_DIR, 'tanda-tangan.jpeg'),
  path.join(CAP_ASSET_DIR, 'tanda-tangan.webp'),
  // fallback kompatibilitas lama
  path.join(LEGACY_SURAT_ASSET_DIR, 'tanda-tangan.png'),
])

function pickFirstExisting(paths) {
  for (const p of paths) {
    if (!p) continue
    try {
      if (fs.existsSync(p)) return p
    } catch {
      // ignore
    }
  }
  return null
}

const CAP_IMAGE_PATH = pickFirstExisting([
  path.join(CAP_ASSET_DIR, 'cap.png'),
  path.join(CAP_ASSET_DIR, 'cap.jpg'),
  path.join(CAP_ASSET_DIR, 'cap.jpeg'),
  path.join(CAP_ASSET_DIR, 'cap.webp'),
  path.join(CAP_ASSET_DIR, 'stempel.png'),
  path.join(CAP_ASSET_DIR, 'stempel.jpg'),
  path.join(CAP_ASSET_DIR, 'stempel.jpeg'),
  path.join(CAP_ASSET_DIR, 'stempel.webp'),
  // fallback kompatibilitas lama
  path.join(LEGACY_SURAT_ASSET_DIR, 'cap.png'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'cap.jpg'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'cap.jpeg'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'cap.webp'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'stempel.png'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'stempel.jpg'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'stempel.jpeg'),
  path.join(LEGACY_SURAT_ASSET_DIR, 'stempel.webp'),
])

const MARGIN = 50
const PAGE_RIGHT = 545
/** Lebar area teks dari margin kiri sampai tepi kanan konten (sama untuk kop, judul, isi) */
const CONTENT_WIDTH = PAGE_RIGHT - MARGIN

/** Kop surat: logo kiri + teks di atas lebar penuh (terpusat terhadap halaman seperti judul surat) */
export function drawLetterhead(doc) {
  const startY = MARGIN
  const logoW = 76
  const logoH = 76

  if (fs.existsSync(LOGO_PATH)) {
    try {
      doc.image(LOGO_PATH, MARGIN, startY, { width: logoW, height: logoH })
    } catch {
      // abaikan jika file rusak
    }
  }

  let y = startY + 6
  doc.font('Helvetica-Bold').fontSize(10)
  doc.text('PEMERINTAHAN KABUPATEN GARUT', MARGIN, y, {
    width: CONTENT_WIDTH,
    align: 'center',
  })
  y = doc.y
  doc.text('KECAMATAN BUNGBULANG', MARGIN, y, {
    width: CONTENT_WIDTH,
    align: 'center',
  })
  y = doc.y + 2
  doc.font('Helvetica-Bold').fontSize(15)
  doc.text('DESA HEGARMANAH', MARGIN, y, {
    width: CONTENT_WIDTH,
    align: 'center',
  })
  y = doc.y + 4
  doc.font('Helvetica').fontSize(9)
  doc.text('Jl. Bungbulang Margalaksana, Hanjuang', MARGIN, y, {
    width: CONTENT_WIDTH,
    align: 'center',
  })
  y = doc.y
  doc.text(
    'Kecamatan Bungbulang, Kabupaten Garut, Jawa Barat 44165',
    MARGIN,
    y,
    { width: CONTENT_WIDTH, align: 'center' },
  )

  const lineY = Math.max(startY + logoH, doc.y) + 10
  doc
    .moveTo(MARGIN, lineY)
    .lineTo(PAGE_RIGHT, lineY)
    .lineWidth(2.5)
    .stroke()
  doc.y = lineY + 18
}

/** Isi surat: rata kiri dari margin (selaras area teks kop) */
const LEFT = MARGIN
/** Lebar kolom label — cukup untuk "Tempat/Tgl Lahir" / "Tempat/Tanggal Lahir" */
const LABEL_COL_W = 192
const COLON_X = LEFT + LABEL_COL_W
/** Kolom ":" tetap sehingga titik dua sejajar */
const COLON_W = 12
const VALUE_X = COLON_X + COLON_W
const VALUE_WIDTH = PAGE_RIGHT - VALUE_X
const BODY_TEXT_WIDTH = CONTENT_WIDTH

/** Posisi blok tanda tangan (kanan bawah) */
const SIG_LEFT = 300
const SIG_WIDTH = PAGE_RIGHT - SIG_LEFT

/** Nama Kepala Desa (tampil di PDF) */
const KEPALA_DESA_NAMA = 'Pendi Effendi'

function drawPemohon(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  drawLabeledRow(doc, 'Nama', surat.nama)
  drawLabeledRow(doc, 'NIK', surat.nik)
  drawLabeledRow(
    doc,
    'Alamat',
    `RT ${surat.rt || '-'} / RW ${surat.rw || '-'}, ${surat.alamat || '-'}`,
  )
}

function fmtTanggalLahirId(tanggal, tempat) {
  const t = tempat ? String(tempat).trim() : ''
  if (!tanggal) return t || '-'
  try {
    const d = new Date(tanggal)
    if (Number.isNaN(d.getTime())) return t || '-'
    const tgl = d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    return t ? `${t}, ${tgl}` : tgl
  } catch {
    return t || '-'
  }
}

/** Tinggi teks terbungkus; doc.x/doc.y harus diset ke sudut kiri atas pengukuran. */
function heightOfWrapped(doc, text, x, y, width) {
  const sx = doc.x
  const sy = doc.y
  doc.x = x
  doc.y = y
  const h = doc.heightOfString(text, { width, lineGap: 1 })
  doc.x = sx
  doc.y = sy
  return h
}

/** Baris label · : · nilai — kolom tetap agar multiline nilai rata di VALUE_X */
function drawLabeledRow(doc, label, value) {
  const v = String(value ?? '-').trim() || '-'
  const rowTop = doc.y
  doc.font('Helvetica').fontSize(11)
  const lineH = doc.currentLineHeight(true)
  const hLabel = heightOfWrapped(doc, label, LEFT, rowTop, LABEL_COL_W)
  const hValue = heightOfWrapped(doc, v, VALUE_X, rowTop, VALUE_WIDTH)
  const h = Math.max(hLabel, hValue, lineH)

  doc.text(label, LEFT, rowTop, {
    width: LABEL_COL_W,
    align: 'left',
    lineGap: 1,
  })
  doc.text(':', COLON_X, rowTop, { lineBreak: false })
  doc.text(v, VALUE_X, rowTop, {
    width: VALUE_WIDTH,
    align: 'left',
    lineGap: 1,
  })
  doc.y = rowTop + h + 5
}

function alamatDomisiliLengkap(surat) {
  const dusun = surat.dusun ? String(surat.dusun).trim() : ''
  const rt = surat.rt ? String(surat.rt).trim() : '-'
  const rw = surat.rw ? String(surat.rw).trim() : '-'
  const alamat = surat.alamat ? String(surat.alamat).trim() : '-'
  const parts = []
  if (dusun) parts.push(`Dusun ${dusun}`)
  parts.push(`RT ${rt} RW ${rw}`)
  if (alamat && alamat !== '-') parts.push(alamat)
  parts.push('Desa Hegarmanah')
  parts.push('Kecamatan Bungbulang')
  parts.push('Kabupaten Garut')
  return parts.join(', ')
}

/** Template resmi Surat Keterangan Domisili (format administrasi desa) */
function drawBodyDomisili(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'NIK', surat.nik)
  drawLabeledRow(doc, 'Nama', surat.nama)
  drawLabeledRow(doc, 'Jenis Kelamin', surat.jenis_kelamin)
  drawLabeledRow(
    doc,
    'Tempat/Tanggal Lahir',
    fmtTanggalLahirId(surat.tanggal_lahir, surat.tempat_lahir),
  )
  drawLabeledRow(doc, 'Status Perkawinan', surat.status_perkawinan)
  drawLabeledRow(doc, 'Pekerjaan', surat.pekerjaan)
  drawLabeledRow(doc, 'Alamat', alamatDomisiliLengkap(surat))
  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  doc.text(
    `Adalah benar warga Desa Hegarmanah yang berdomisili pada alamat tersebut di atas. Surat keterangan domisili ini diberikan untuk keperluan ${keperluan}. Demikian surat keterangan ini dibuat untuk diketahui dan digunakan sebagaimana mestinya.`,
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'justify' },
  )
}

/** Template SKU — sama struktur domisili + jenis & lama usaha */
function drawBodySku(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', surat.nama)
  drawLabeledRow(doc, 'NIK', surat.nik)
  drawLabeledRow(
    doc,
    'Tempat/Tanggal Lahir',
    fmtTanggalLahirId(surat.tanggal_lahir, surat.tempat_lahir),
  )
  drawLabeledRow(doc, 'Jenis Kelamin', surat.jenis_kelamin)
  drawLabeledRow(doc, 'Pekerjaan', surat.pekerjaan)
  drawLabeledRow(doc, 'Alamat', alamatDomisiliLengkap(surat))
  drawLabeledRow(doc, 'Jenis Usaha', surat.jenis_usaha)
  drawLabeledRow(doc, 'Lama Usaha', surat.lama_usaha)
  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  const ju = String(surat.jenis_usaha || '-').trim()
  const lu = String(surat.lama_usaha || '-').trim()
  doc.text(
    `Adalah benar warga Desa Hegarmanah yang menjalankan usaha ${ju}, selama ${lu}, dengan alamat usaha sesuai data di atas. Surat keterangan usaha ini diberikan untuk keperluan ${keperluan}. Demikian surat keterangan ini dibuat untuk diketahui dan dipergunakan sebagaimana mestinya.`,
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'justify' },
  )
}

/** Template SKTM — struktur sama dengan domisili (pejabat + blok data + paragraf penutup) */
function drawBodySktm(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', surat.nama)
  drawLabeledRow(doc, 'NIK', surat.nik)
  drawLabeledRow(
    doc,
    'Tempat/Tgl Lahir',
    fmtTanggalLahirId(surat.tanggal_lahir, surat.tempat_lahir),
  )
  drawLabeledRow(doc, 'Jenis Kelamin', surat.jenis_kelamin)
  drawLabeledRow(doc, 'Agama', surat.agama)
  drawLabeledRow(doc, 'Pekerjaan', surat.pekerjaan)
  drawLabeledRow(doc, 'Alamat', alamatDomisiliLengkap(surat))
  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  doc.text(
    `Adalah benar warga Desa Hegarmanah yang termasuk keluarga tidak mampu menurut indikasi administrasi desa. Surat keterangan tidak mampu (SKTM) ini diberikan untuk keperluan ${keperluan}. Demikian surat keterangan ini dibuat untuk diketahui dan dipergunakan sebagaimana mestinya.`,
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'justify' },
  )
}

/** Template Surat Keterangan Belum Menikah — sama struktur SKTM */
function drawBodyBelumMenikah(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', surat.nama)
  drawLabeledRow(doc, 'NIK', surat.nik)
  drawLabeledRow(
    doc,
    'Tempat/Tgl Lahir',
    fmtTanggalLahirId(surat.tanggal_lahir, surat.tempat_lahir),
  )
  drawLabeledRow(doc, 'Jenis Kelamin', surat.jenis_kelamin)
  drawLabeledRow(doc, 'Agama', surat.agama)
  drawLabeledRow(doc, 'Pekerjaan', surat.pekerjaan)
  drawLabeledRow(doc, 'Alamat', alamatDomisiliLengkap(surat))
  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  const yPara = doc.y
  doc.font('Helvetica').fontSize(11)
  doc.text(
    'Adalah benar warga Desa Hegarmanah yang berdasarkan data administrasi desa belum tercatat menikah (',
    LEFT,
    yPara,
    {
      width: BODY_TEXT_WIDTH,
      align: 'justify',
      continued: true,
      lineGap: 1,
    },
  )
  doc.font('Helvetica-Bold').text('BELUM PERNAH MENIKAH', {
    width: BODY_TEXT_WIDTH,
    align: 'justify',
    continued: true,
    lineGap: 1,
  })
  doc.font('Helvetica').text(
    `). Surat keterangan belum menikah ini diberikan untuk keperluan ${keperluan}. Demikian surat keterangan ini dibuat untuk diketahui dan dipergunakan sebagaimana mestinya.`,
    { width: BODY_TEXT_WIDTH, align: 'justify', lineGap: 1 },
  )
}

/** Surat Pengantar Keterangan Baik — tabel identitas lengkap (seperti domisili/SKTM) */
function drawBodyPengantarKeteranganBaik(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'NIK', surat.nik)
  drawLabeledRow(doc, 'Nama', surat.nama)
  drawLabeledRow(doc, 'Jenis Kelamin', surat.jenis_kelamin)
  drawLabeledRow(
    doc,
    'Tempat/Tanggal Lahir',
    fmtTanggalLahirId(surat.tanggal_lahir, surat.tempat_lahir),
  )
  drawLabeledRow(doc, 'Status Perkawinan', surat.status_perkawinan)
  drawLabeledRow(doc, 'Pekerjaan', surat.pekerjaan)
  drawLabeledRow(doc, 'Alamat', alamatDomisiliLengkap(surat))

  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  doc.text(
    `Berdasarkan data administrasi desa dan keterangan umum di lingkungan tempat tinggalnya, yang bersangkutan berkelakuan baik dan tidak sedang dalam permasalahan yang meresahkan masyarakat. Surat pengantar keterangan baik ini diberikan untuk keperluan ${keperluan}. Demikian surat pengantar ini dibuat untuk diketahui dan dipergunakan sebagaimana mestinya.`,
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'justify' },
  )
}

function fmtTanggalLahirAnak(surat) {
  const raw = surat.lahir_tanggal
  if (raw == null || raw === '') return '-'
  try {
    const d = raw instanceof Date ? raw : new Date(raw)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return '-'
  }
}

/** Surat Keterangan Lahir — narasi kelahiran (sedikit berbeda dari surat data-tabel) */
function drawBodyKelahiran(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)

  const hari = String(surat.lahir_hari || '-').trim()
  const tgl = fmtTanggalLahirAnak(surat)
  const di = String(surat.lahir_di || '-').trim()
  const namaAnak = String(surat.lahir_nama_anak || '-').trim()
  const jkAnak = String(surat.lahir_jenis_kelamin_anak || '-').trim()
  const namaIbu = String(surat.lahir_nama_ibu || '-').trim()
  const umurIbu = String(surat.lahir_umur_ibu || '-').trim()
  const kerjaIbu = String(surat.lahir_pekerjaan_ibu || '-').trim()
  const alamatOrtu = String(surat.lahir_alamat || '-').trim()
  const namaAyah = String(surat.lahir_nama_ayah || '-').trim()
  const umurAyah = String(surat.lahir_umur_ayah || '-').trim()
  const kerjaAyah = String(surat.lahir_pekerjaan_ayah || '-').trim()

 
  drawLabeledRow(doc, 'Hari', hari)
  drawLabeledRow(doc, 'Tanggal', tgl)
  drawLabeledRow(doc, 'Tempat', di)
  drawLabeledRow(doc, 'Telah Lahir Anak', namaAnak)
  drawLabeledRow(doc, 'Jenis Kelamin Anak', jkAnak)
  drawLabeledRow(doc, 'Nama Ibu', namaIbu)
  drawLabeledRow(doc, 'Umur Ibu', umurIbu)
  drawLabeledRow(doc, 'Pekerjaan Ibu', kerjaIbu)
  drawLabeledRow(doc, 'Alamat Ortu', alamatOrtu)
  drawLabeledRow(doc, 'Nama Ayah', namaAyah)
  drawLabeledRow(doc, 'Umur Ayah', umurAyah)
  drawLabeledRow(doc, 'Pekerjaan Ayah', kerjaAyah)

  
  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  doc.text(
    `Surat keterangan kelahiran ini dibuat untuk keperluan ${keperluan}. Demikian surat keterangan ini dibuat untuk diketahui dan dipergunakan sebagaimana mestinya.`,
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'justify' },
  )
}

function fmtTanggalJenazah(surat, field) {
  const raw = surat[field]
  if (raw == null || raw === '') return '-'
  try {
    const d = raw instanceof Date ? raw : new Date(raw)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return '-'
  }
}

/** Surat Keterangan Kematian — identitas jenazah + keterangan meninggal */
function drawBodyKematian(doc, surat) {
  doc.font('Helvetica').fontSize(11)
  doc.text('Yang bertanda tangan di bawah ini:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.65)
  drawLabeledRow(doc, 'Nama', KEPALA_DESA_NAMA)
  drawLabeledRow(
    doc,
    'Jabatan',
    'Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut',
  )
  doc.moveDown(0.85)
  doc.text('Dengan ini menerangkan bahwa:', LEFT, doc.y, {
    width: BODY_TEXT_WIDTH,
    align: 'left',
  })
  doc.moveDown(0.55)
  doc.font('Helvetica-Bold').fontSize(11)
  doc.text('Identitas jenazah', LEFT, doc.y, { width: BODY_TEXT_WIDTH, align: 'left' })
  doc.moveDown(0.45)
  doc.font('Helvetica').fontSize(11)

  const ttlJenazah = fmtTanggalLahirId(
    surat.mati_tanggal_lahir,
    surat.mati_tempat_lahir,
  )

  drawLabeledRow(doc, 'Nama', surat.mati_nama_jenazah)
  drawLabeledRow(doc, 'Tempat / Tanggal Lahir', ttlJenazah)
  drawLabeledRow(doc, 'Jenis Kelamin', surat.mati_jenis_kelamin)
  drawLabeledRow(doc, 'Pekerjaan', surat.mati_pekerjaan)
  drawLabeledRow(doc, 'Alamat Rumah', surat.mati_alamat_jenazah)
  drawLabeledRow(doc, 'Agama', surat.mati_agama)

  doc.moveDown(0.75)
  doc.text(
    'Yang bersangkutan benar telah Meninggal Dunia pada:',
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'left' },
  )
  doc.moveDown(0.55)

  const tglMati = fmtTanggalJenazah(surat, 'mati_tanggal_kematian')
  const hariTgl =
    tglMati !== '-'
      ? `${String(surat.mati_hari_kematian || '').trim()}, ${tglMati}`
      : String(surat.mati_hari_kematian || '-').trim() || '-'

  drawLabeledRow(doc, 'Hari / Tanggal', hariTgl)
  drawLabeledRow(doc, 'Jam', surat.mati_jam_kematian)
  drawLabeledRow(doc, 'Sebab Kematian', surat.mati_sebab)
  drawLabeledRow(
    doc,
    'Yang Menerangkan Kematian',
    String(surat.nama || '-').trim() || '-',
  )
  drawLabeledRow(doc, 'Tempat Kematian', surat.mati_tempat_kematian)

  doc.moveDown(0.85)
  const keperluan = String(surat.keperluan || '-').trim()
  doc.text(
    `Surat keterangan kematian ini dibuat untuk keperluan ${keperluan}. Demikian surat keterangan ini dibuat untuk diketahui dan dipergunakan sebagaimana mestinya.`,
    LEFT,
    doc.y,
    { width: BODY_TEXT_WIDTH, align: 'justify' },
  )
}

function paragraph(doc, text) {
  doc.font('Helvetica').fontSize(11).text(text, { align: 'justify' })
}

function keperluanBlock(doc, surat) {
  doc.moveDown(1)
  doc.text(
    'Surat ini dibuat untuk keperluan sebagai berikut:',
    { align: 'justify' },
  )
  doc.moveDown(0.5)
  doc.font('Helvetica-Bold').text(`"${surat.keperluan || '-'}"`, {
    align: 'center',
  })
  doc.font('Helvetica')
}

function closingStandard(doc) {
  doc.moveDown(1.2)
  paragraph(
    doc,
    'Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.',
  )
}

function openingKepalaDesa(doc) {
  paragraph(
    doc,
    'Yang bertanda tangan di bawah ini, Kepala Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut, dengan ini menerangkan bahwa:',
  )
}

/** Judul surat + nomor (setelah kop) — pusat sama dengan kop (lebar CONTENT_WIDTH) */
export function drawTitleBlock(doc, surat) {
  doc.font('Helvetica-Bold').fontSize(13)
  doc.text(
    String(surat.jenis_surat || 'Surat Keterangan').toUpperCase(),
    MARGIN,
    doc.y,
    { width: CONTENT_WIDTH, align: 'center' },
  )
  doc.moveDown(0.4)
  doc.font('Helvetica').fontSize(11)
  doc.text(`Nomor: ${surat.nomor_pengajuan}`, MARGIN, doc.y, {
    width: CONTENT_WIDTH,
    align: 'center',
  })
  doc.moveDown(1.2)
}

/** Isi surat — berbeda per jenis; fallback ke template umum */
export function drawSuratBodyByJenis(doc, surat) {
  const jenis = String(surat.jenis_surat || '').trim()

  const templates = {
    'Surat Keterangan Kematian': () => {
      drawBodyKematian(doc, surat)
    },

    'Surat Keterangan Domisili': () => {
      drawBodyDomisili(doc, surat)
    },

    'Surat Keterangan Usaha (SKU)': () => {
      drawBodySku(doc, surat)
    },

    'Surat Keterangan Tidak Mampu (SKTM)': () => {
      drawBodySktm(doc, surat)
    },

    'Surat Keterangan Pindah': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang mengajukan keterangan pindah domisili/kependudukan sesuai keperluan administrasi.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Keterangan Belum Menikah': () => {
      drawBodyBelumMenikah(doc, surat)
    },

    'Surat Keterangan Suami Istri': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang dalam pengajuan ini memerlukan keterangan status perkawinan suami istri untuk keperluan administrasi.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Keterangan Ahli Waris': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang mengajukan surat pengantar/keterangan terkait ahli waris sesuai data yang disampaikan, untuk proses administrasi lebih lanjut.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Keterangan Beda Nama': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar satu orang yang sama dengan identitas di atas, dan perbedaan penulisan nama pada dokumen terkait merupakan variasi penulisan yang lazim terjadi pada administrasi.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Keterangan Miskin': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang termasuk keluarga ekonomi lemah/miskin menurut indikasi administrasi desa.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Keterangan Lahir': () => {
      drawBodyKelahiran(doc, surat)
    },

    'Surat Keterangan Penghasilan': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang mengajukan keterangan penghasilan berdasarkan pengakuan dan data umum yang disampaikan, untuk keperluan administrasi.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Pengantar RT/RW': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang mengajukan surat pengantar untuk keperluan administrasi di tingkat RT/RW atau instansi terkait.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Pengantar Keterangan Baik': () => {
      drawBodyPengantarKeteranganBaik(doc, surat)
    },

    'Surat Keterangan Tanggungan': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang mengajukan keterangan status tanggungan keluarga untuk keperluan administrasi (asuransi, bantuan, atau lainnya).',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },

    'Surat Keterangan Kehilangan Dokumen': () => {
      openingKepalaDesa(doc)
      doc.moveDown(1)
      drawPemohon(doc, surat)
      doc.moveDown(1)
      paragraph(
        doc,
        'Adalah benar warga Desa Hegarmanah yang mengajukan keterangan kehilangan dokumen untuk keperluan penggantian atau laporan administrasi.',
      )
      keperluanBlock(doc, surat)
      closingStandard(doc)
    },
  }

  const fn = templates[jenis]
  if (fn) {
    fn()
    return
  }

  openingKepalaDesa(doc)
  doc.moveDown(1)
  drawPemohon(doc, surat)
  doc.moveDown(1)
  paragraph(
    doc,
    'Adalah benar warga Desa Hegarmanah yang berdasarkan data administrasi kami, dan surat keterangan ini dibuat untuk keperluan:',
  )
  keperluanBlock(doc, surat)
  closingStandard(doc)
}

/**
 * Penutup surat: tanggal + jabatan di kanan, lalu ruang TTD (footer) di bawahnya.
 */
export function drawSignatureBlock(doc, surat) {
  const approvalDate = surat.tanggal_approval
    ? new Date(surat.tanggal_approval)
    : new Date()
  const tanggalStr = approvalDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  // Jaga agar blok tanda tangan tidak memakan ruang vertikal berlebih.
  doc.moveDown(1.2)
  doc.font('Helvetica').fontSize(11)

  doc.text(`Hegarmanah, ${tanggalStr}`, SIG_LEFT, doc.y, {
    width: SIG_WIDTH,
    align: 'right',
  })
  doc.moveDown(0.55)
  doc.text('Kepala Desa', SIG_LEFT, doc.y, {
    width: SIG_WIDTH,
    align: 'right',
  })
  doc.moveDown(0.12)
  doc.font('Helvetica-Bold').text('Desa Hegarmanah', SIG_LEFT, doc.y, {
    width: SIG_WIDTH,
    align: 'right',
  })
  doc.font('Helvetica')

  // TTD basah + cap/stempel: dirapatkan dan dipusatkan vertikal dalam blok kanan.
  doc.moveDown(0.45)
  const yStart = doc.y

  const signW = 118
  const signH = 48
  // Cap sedikit diperbesar agar tetap terlihat tegas.
  const capW = 86
  const capH = 86

  const xSign = PAGE_RIGHT - signW
  const ySign = yStart + 16

  // Cap berada di kolom kanan dan menimpa tanda tangan (layout administrasi umum).
  const xCap = PAGE_RIGHT - capW
  const yCap = yStart + 2

  if (fs.existsSync(TTD_IMAGE_PATH)) {
    try {
      doc.image(TTD_IMAGE_PATH, xSign, ySign, { width: signW, height: signH })
    } catch {
      // ignore
    }
  }

  if (CAP_IMAGE_PATH && fs.existsSync(CAP_IMAGE_PATH)) {
    try {
      if (typeof doc.opacity === 'function') doc.opacity(0.9)
      doc.image(CAP_IMAGE_PATH, xCap, yCap, { width: capW, height: capH })
      if (typeof doc.opacity === 'function') doc.opacity(1)
    } catch {
      // ignore
    }
  }

  // Ruang minimum agar nama tidak menimpa gambar, namun tetap hemat tinggi blok.
  const imageBottom = Math.max(ySign + signH, yCap + capH)
  doc.y = Math.max(doc.y, imageBottom + 4)
  doc.font('Helvetica-Bold').fontSize(11)
  doc.text(KEPALA_DESA_NAMA, SIG_LEFT, doc.y, {
    width: SIG_WIDTH,
    align: 'right',
  })
  doc.font('Helvetica')
}
