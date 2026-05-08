import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'

import authRoutes from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import suratRoutes from './routes/surat.js'
import pagesRoutes from './routes/pages.js'
import desaProfileRoutes from './routes/desaProfile.js'
import visiMisiRoutes from './routes/visiMisi.js'
import dataPendudukRoutes from './routes/dataPenduduk.js'
import dataKesehatanRoutes from './routes/dataKesehatan.js'
import dataPendidikanRoutes from './routes/dataPendidikan.js'
import dataMasjidRoutes from './routes/dataMasjid.js'
import kepalaDesaProfileRoutes from './routes/kepalaDesaProfile.js'
import lembagaProfilesRoutes from './routes/lembagaProfiles.js'
import galleryRoutes from './routes/gallery.js'
import newsRoutes from './routes/news.js'
import agendaRoutes from './routes/agenda.js'
import uploadStrukturOrganisasiRoutes from './routes/uploadStrukturOrganisasi.js'
import uploadDesaProfileRoutes from './routes/uploadDesaProfile.js'
import uploadGalleryRoutes from './routes/uploadGallery.js'
import uploadDataMasjidRoutes from './routes/uploadDataMasjid.js'
import uploadDataKesehatanRoutes from './routes/uploadDataKesehatan.js'
import uploadDataPendidikanRoutes from './routes/uploadDataPendidikan.js'
import uploadDataPendudukRoutes from './routes/uploadDataPenduduk.js'
import uploadNewsRoutes from './routes/uploadNews.js'
import uploadUserProfileRoutes from './routes/uploadUserProfile.js'
import { runSuratDocCleanup } from './jobs/suratDocCleanup.js'
import { ensureCsrfCookie, requireCsrf } from './middleware/csrf.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()

const {
  PORT = '5000',
  CORS_ORIGIN = 'http://localhost:5173',
  SURAT_DOC_TTL_DAYS = '7',
  SURAT_CLEANUP_INTERVAL_HOURS = '24',
} = process.env

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

app.use(
  cors({
    origin: CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))

// Terapkan rate limit terutama untuk auth.
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  }),
)

// Rate limit untuk endpoint sensitif (upload & pengajuan surat) agar mengurangi abuse/bruteforce.
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
})
app.use('/api/surat', sensitiveLimiter)
app.use('/api/uploads', sensitiveLimiter)
app.use('/api/profile', sensitiveLimiter)

// CSRF: untuk request mutasi, wajib header x-csrf-token = cookie desa_csrf_token.
app.use((req, res, next) => {
  // Pastikan token CSRF tersedia untuk sesi yang pakai cookie auth.
  const hasAuthCookie = String(req.headers.cookie || '').includes('desa_access_token=')
  if (hasAuthCookie) {
    ensureCsrfCookie(req, res)
  }
  next()
})
app.use('/api', (req, res, next) => {
  const pathName = String(req.path || '')
  const method = String(req.method || '').toUpperCase()
  const isAuthBootstrap =
    pathName === '/auth/login' ||
    pathName === '/auth/register' ||
    (pathName === '/auth/csrf' && method === 'GET')
  if (isAuthBootstrap) return next()
  return requireCsrf(req, res, next)
})

// Dokumen surat (KTP/KK) berisi data sensitif — jangan bisa diakses publik via static files.
app.use('/uploads/surat', (_req, res) => {
  return res.status(404).json({ message: 'Not found' })
})
app.use('/uploads/user-ktp', (_req, res) => {
  return res.status(404).json({ message: 'Not found' })
})

app.use(
  '/uploads',
  express.static(path.join(__dirname, '../uploads'), {
    maxAge: '7d',
    fallthrough: true,
  }),
)

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/surat', suratRoutes)
app.use('/api/pages', pagesRoutes)
app.use('/api/desa-profile', desaProfileRoutes)
app.use('/api/visi-misi', visiMisiRoutes)
app.use('/api/data-penduduk', dataPendudukRoutes)
app.use('/api/data-kesehatan', dataKesehatanRoutes)
app.use('/api/data-pendidikan', dataPendidikanRoutes)
app.use('/api/data-masjid', dataMasjidRoutes)
app.use('/api/kepala-desa-profile', kepalaDesaProfileRoutes)
app.use('/api/lembaga-profiles', lembagaProfilesRoutes)
app.use('/api/gallery', galleryRoutes)
app.use('/api/news', newsRoutes)
app.use('/api/agenda', agendaRoutes)
app.use('/api/uploads/struktur-organisasi', uploadStrukturOrganisasiRoutes)
app.use('/api/uploads/desa-profile', uploadDesaProfileRoutes)
app.use('/api/uploads/gallery', uploadGalleryRoutes)
app.use('/api/uploads/data-masjid', uploadDataMasjidRoutes)
app.use('/api/uploads/data-kesehatan', uploadDataKesehatanRoutes)
app.use('/api/uploads/data-pendidikan', uploadDataPendidikanRoutes)
app.use('/api/uploads/data-penduduk', uploadDataPendudukRoutes)
app.use('/api/uploads/news', uploadNewsRoutes)
app.use('/api/uploads/user-profile', uploadUserProfileRoutes)

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' })
})

app.listen(Number(PORT), () => {
  console.log(`Server berjalan di http://localhost:${PORT}`)
})

// Cleanup otomatis dokumen surat (KTP/KK) yang terlalu lama tersimpan.
;(async () => {
  try {
    const ttlDays = Number(SURAT_DOC_TTL_DAYS)
    const res = await runSuratDocCleanup({ ttlDays })
    if (res?.affected) {
      console.log(`[cleanup] surat docs deleted: ${res.affected} (ttlDays=${res.ttlDays})`)
    }
  } catch (err) {
    console.error('[cleanup] surat docs cleanup failed:', err?.message || err)
  }
})()

const intervalHours = Number(SURAT_CLEANUP_INTERVAL_HOURS)
const safeHours = Number.isFinite(intervalHours) && intervalHours > 0 ? intervalHours : 24
setInterval(async () => {
  try {
    const ttlDays = Number(SURAT_DOC_TTL_DAYS)
    const res = await runSuratDocCleanup({ ttlDays })
    if (res?.affected) {
      console.log(`[cleanup] surat docs deleted: ${res.affected} (ttlDays=${res.ttlDays})`)
    }
  } catch (err) {
    console.error('[cleanup] surat docs cleanup failed:', err?.message || err)
  }
}, safeHours * 60 * 60 * 1000)

