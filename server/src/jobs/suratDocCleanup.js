import { pool } from '../db.js'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs/promises'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOADS_ROOT = path.join(__dirname, '../../uploads')

async function deleteUploadedSuratDoc(uploadUrl) {
  const u = String(uploadUrl || '').trim()
  if (!u) return
  if (!u.startsWith('/uploads/surat/')) return
  const rel = u.replace(/^\/uploads\//, '')
  if (!rel.startsWith('surat/') || rel.includes('..')) return
  const abs = path.join(UPLOADS_ROOT, rel)
  try {
    await fs.unlink(abs)
  } catch {
    // ignore
  }
}

/**
 * Hapus otomatis dokumen KTP/KK yang terlalu lama tersimpan.
 * Default: pengajuan berstatus proses/revisi yang dibuat > ttlDays lalu.
 */
export async function runSuratDocCleanup({ ttlDays = 7 } = {}) {
  const days = Number(ttlDays)
  const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 7

  const statuses = ['menunggu_verifikasi', 'menunggu_approval', 'revisi']
  const [rows] = await pool.query(
    `
    SELECT id, dokumen_ktp, dokumen_kk
    FROM surat_pengajuan
    WHERE status IN (?,?,?)
      AND created_at < (NOW() - INTERVAL ? DAY)
      AND (dokumen_ktp IS NOT NULL OR dokumen_kk IS NOT NULL)
    `,
    [...statuses, safeDays],
  )

  if (!rows || rows.length === 0) return { ttlDays: safeDays, affected: 0 }

  for (const r of rows) {
    const id = Number(r.id)
    const ktp = r.dokumen_ktp
    const kk = r.dokumen_kk

    await Promise.all([deleteUploadedSuratDoc(ktp), deleteUploadedSuratDoc(kk)])

    if (Number.isFinite(id)) {
      await pool.query(
        `
        UPDATE surat_pengajuan
        SET dokumen_ktp = NULL,
            dokumen_kk = NULL
        WHERE id = ?
        `,
        [id],
      )
    }
  }

  return { ttlDays: safeDays, affected: rows.length }
}

