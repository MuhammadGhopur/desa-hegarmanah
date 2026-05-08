import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

const JENIS_SKU = 'Surat Keterangan Usaha (SKU)'
const JENIS_LAHIR = 'Surat Keterangan Lahir'
const JENIS_MATI = 'Surat Keterangan Kematian'

const EMPTY_LAHIR_DRAFT = {
  lahir_hari: '',
  lahir_tanggal: '',
  lahir_di: '',
  lahir_nama_anak: '',
  lahir_jenis_kelamin_anak: '',
  lahir_nama_ibu: '',
  lahir_umur_ibu: '',
  lahir_pekerjaan_ibu: '',
  lahir_alamat: '',
  lahir_nama_ayah: '',
  lahir_umur_ayah: '',
  lahir_pekerjaan_ayah: '',
}

const EMPTY_MATI_DRAFT = {
  mati_nama_jenazah: '',
  mati_tempat_lahir: '',
  mati_tanggal_lahir: '',
  mati_jenis_kelamin: '',
  mati_pekerjaan: '',
  mati_alamat_jenazah: '',
  mati_agama: '',
  mati_hari_kematian: '',
  mati_tanggal_kematian: '',
  mati_jam_kematian: '',
  mati_sebab: '',
  mati_tempat_kematian: '',
}

const SURAT_PAGE_SIZE = 10

const TAB_ITEMS = [
  { key: 'all', label: 'Semua' },
  { key: 'menunggu_verifikasi', label: 'Menunggu Verifikasi' },
  { key: 'disetujui', label: 'Disetujui' },
  { key: 'ditolak', label: 'Ditolak' },
]

function getStatusLabel(status) {
  if (status === 'menunggu_verifikasi') return 'Menunggu Verifikasi'
  if (status === 'disetujui') return 'Disetujui'
  if (status === 'ditolak') return 'Ditolak'
  return 'Diproses'
}

function getStatusBadgeClass(status) {
  if (status === 'menunggu_verifikasi') return 'bg-amber-100 text-amber-700'
  if (status === 'disetujui') return 'bg-emerald-100 text-emerald-700'
  if (status === 'ditolak') return 'bg-rose-100 text-rose-700'
  return 'bg-slate-100 text-slate-600'
}

function RequestsPage({ isActive }) {
  const [activeTab, setActiveTab] = useState('all')
  const [suratList, setSuratList] = useState([])
  const [loadingSurat, setLoadingSurat] = useState(false)
  const [errorSurat, setErrorSurat] = useState('')
  const [successSurat, setSuccessSurat] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [processingId, setProcessingId] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [suratListPage, setSuratListPage] = useState(1)
  const [filter, setFilter] = useState({ q: '' })

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detailData, setDetailData] = useState(null)

  const [draftForm, setDraftForm] = useState({
    jenis_surat: '',
    keperluan: '',
    jenis_usaha: '',
    lama_usaha: '',
    ...EMPTY_LAHIR_DRAFT,
    ...EMPTY_MATI_DRAFT,
  })
  const [draftSaving, setDraftSaving] = useState(false)
  const [draftMsg, setDraftMsg] = useState('')

  const [docPreview, setDocPreview] = useState({
    ktp: { url: '', contentType: '', loading: false, error: '' },
    kk: { url: '', contentType: '', loading: false, error: '' },
  })

  function clearDocPreview() {
    setDocPreview((prev) => {
      for (const k of ['ktp', 'kk']) {
        const u = prev?.[k]?.url
        if (u) window.URL.revokeObjectURL(u)
      }
      return {
        ktp: { url: '', contentType: '', loading: false, error: '' },
        kk: { url: '', contentType: '', loading: false, error: '' },
      }
    })
  }

  async function loadDokumenPreview(suratId, kind) {
    setDocPreview((p) => ({
      ...p,
      [kind]: { ...p[kind], loading: true, error: '' },
    }))
    try {
      const res = await api.get(`/surat/${suratId}/dokumen`, {
        params: { kind },
        responseType: 'blob',
      })
      const ct = res.headers?.['content-type'] || res.data?.type || 'application/octet-stream'
      const blob = new Blob([res.data], { type: ct })
      const url = window.URL.createObjectURL(blob)
      setDocPreview((p) => {
        const old = p?.[kind]?.url
        if (old) window.URL.revokeObjectURL(old)
        return {
          ...p,
          [kind]: { url, contentType: ct, loading: false, error: '' },
        }
      })
    } catch (err) {
      console.error('Gagal memuat dokumen', err)
      setDocPreview((p) => ({
        ...p,
        [kind]: {
          url: '',
          contentType: '',
          loading: false,
          error: err?.response?.data?.message || 'Gagal memuat dokumen.',
        },
      }))
    }
  }

  function resetDetailState() {
    setDetailError('')
    setDetailData(null)
    setDraftForm({
      jenis_surat: '',
      keperluan: '',
      jenis_usaha: '',
      lama_usaha: '',
      ...EMPTY_LAHIR_DRAFT,
      ...EMPTY_MATI_DRAFT,
    })
    setDraftMsg('')
    setDraftSaving(false)
    clearDocPreview()
  }

  const preferredDocKind = useMemo(() => {
    const surat = detailData?.surat
    if (surat?.dokumen_ktp) return 'ktp'
    if (surat?.dokumen_kk) return 'kk'
    return null
  }, [detailData])

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function loadSuratList(options = {}) {
    const { tabKey = activeTab, q = filter.q, notifyOnSuccess = false } = options
    setLoadingSurat(true)
    setErrorSurat('')
    if (notifyOnSuccess) {
      setSuccessSurat('')
      setSuccessTone('ok')
    }
    try {
      const params = {}
      if (tabKey && tabKey !== 'all') params.status = tabKey
      if (q && q.trim()) params.q = q.trim()
      const res = await api.get('/surat/admin', { params })
      setSuratList(res.data.surat || [])
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccessSurat('Data pengajuan surat berhasil dimuat.')
      }
    } catch (err) {
      console.error('Gagal memuat daftar surat', err)
      setErrorSurat(
        formatAdminApiError(err, 'Memuat pengajuan surat'),
      )
      scrollToTop()
    } finally {
      setLoadingSurat(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setSuratListPage(1)
    setErrorSurat('')
    setSuccessSurat('')
    setSuccessTone('ok')
    loadSuratList({ tabKey: activeTab })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, activeTab])

  useEffect(() => {
    const validIds = new Set(suratList.map((it) => String(it.id)))
    setSelectedIds((prev) => prev.filter((id) => validIds.has(String(id))))
  }, [suratList])

  const suratTotalPages = Math.max(1, Math.ceil(suratList.length / SURAT_PAGE_SIZE) || 1)

  useEffect(() => {
    if (!isActive) return
    if (suratListPage > suratTotalPages) setSuratListPage(suratTotalPages)
  }, [isActive, suratList.length, suratListPage, suratTotalPages])

  const suratPageItems = useMemo(() => {
    const page = Math.min(Math.max(1, suratListPage), suratTotalPages)
    const start = (page - 1) * SURAT_PAGE_SIZE
    return suratList.slice(start, start + SURAT_PAGE_SIZE)
  }, [suratList, suratListPage, suratTotalPages])

  async function handleVerify(id) {
    if (!window.confirm('Setujui & terbitkan surat ini?')) {
      return
    }
    setProcessingId(id)
    setErrorSurat('')
    setSuccessSurat('')
    setSuccessTone('ok')
    try {
      await api.put(`/surat/${id}/verify`)
      setSuccessTone('ok')
      setSuccessSurat('Surat berhasil disetujui & diterbitkan.')
      await loadSuratList({ tabKey: activeTab })
      scrollToTop()
    } catch (err) {
      console.error('Gagal verifikasi surat', err)
      setErrorSurat(formatAdminApiError(err, 'Menyetujui surat'))
      scrollToTop()
    } finally {
      setProcessingId(null)
    }
  }

  async function handleAdminReject(id) {
    const catatan = window.prompt('Masukkan alasan penolakan (wajib diisi):', '')
    if (!catatan || !catatan.trim()) {
      return
    }
    setProcessingId(id)
    setErrorSurat('')
    setSuccessSurat('')
    setSuccessTone('ok')
    try {
      await api.put(`/surat/${id}/admin-reject`, { catatan })
      setSuccessTone('ok')
      setSuccessSurat('Pengajuan berhasil ditolak.')
      await loadSuratList({ tabKey: activeTab })
      scrollToTop()
    } catch (err) {
      console.error('Gagal menolak surat', err)
      setErrorSurat(formatAdminApiError(err, 'Menolak surat'))
      scrollToTop()
    } finally {
      setProcessingId(null)
    }
  }

  async function handleDelete(id) {
    if (!id) return
    const ok = window.confirm('Hapus pengajuan surat ini? Tindakan ini tidak bisa dibatalkan.')
    if (!ok) return

    setProcessingId(id)
    setErrorSurat('')
    setSuccessSurat('')
    setSuccessTone('ok')
    try {
      await api.delete(`/surat/${id}`)
      if (detailData?.surat?.id === id) {
        setDetailOpen(false)
      }
      setSuccessTone('ok')
      setSuccessSurat('Pengajuan surat berhasil dihapus.')
      await loadSuratList({ tabKey: activeTab })
      scrollToTop()
    } catch (err) {
      console.error('Gagal menghapus surat', err)
      setErrorSurat(formatAdminApiError(err, 'Menghapus surat'))
      scrollToTop()
    } finally {
      setProcessingId(null)
    }
  }

  async function handleDeleteSelected() {
    if (selectedIds.length === 0) return
    const total = selectedIds.length
    const ok = window.confirm(
      total > 1
        ? `Hapus ${total} pengajuan surat terpilih? Tindakan ini tidak bisa dibatalkan.`
        : 'Hapus 1 pengajuan surat terpilih? Tindakan ini tidak bisa dibatalkan.',
    )
    if (!ok) return

    setProcessingId('bulk-delete')
    setErrorSurat('')
    setSuccessSurat('')
    setSuccessTone('ok')
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/surat/${id}`)))
      setSelectedIds([])
      if (selectedIds.includes(String(detailData?.surat?.id || ''))) setDetailOpen(false)
      setSuccessTone('ok')
      setSuccessSurat(
        total > 1 ? `${total} pengajuan surat berhasil dihapus.` : 'Pengajuan surat berhasil dihapus.',
      )
      await loadSuratList({ tabKey: activeTab })
      scrollToTop()
    } catch (err) {
      console.error('Gagal menghapus pengajuan terpilih', err)
      setErrorSurat(formatAdminApiError(err, 'Menghapus pengajuan terpilih'))
      scrollToTop()
    } finally {
      setProcessingId(null)
    }
  }

  async function openDetail(id) {
    setDetailOpen(true)
    resetDetailState()
    setDetailLoading(true)
    try {
      const res = await api.get(`/surat/admin/${id}`)
      setDetailData(res.data)

      const surat = res.data?.surat
      setDraftForm({
        jenis_surat: surat?.jenis_surat || '',
        keperluan: surat?.keperluan || '',
        jenis_usaha: surat?.jenis_usaha || '',
        lama_usaha: surat?.lama_usaha || '',
        lahir_hari: surat?.lahir_hari || '',
        lahir_tanggal: surat?.lahir_tanggal
          ? String(surat.lahir_tanggal).slice(0, 10)
          : '',
        lahir_di: surat?.lahir_di || '',
        lahir_nama_anak: surat?.lahir_nama_anak || '',
        lahir_jenis_kelamin_anak: surat?.lahir_jenis_kelamin_anak || '',
        lahir_nama_ibu: surat?.lahir_nama_ibu || '',
        lahir_umur_ibu: surat?.lahir_umur_ibu || '',
        lahir_pekerjaan_ibu: surat?.lahir_pekerjaan_ibu || '',
        lahir_alamat: surat?.lahir_alamat || '',
        lahir_nama_ayah: surat?.lahir_nama_ayah || '',
        lahir_umur_ayah: surat?.lahir_umur_ayah || '',
        lahir_pekerjaan_ayah: surat?.lahir_pekerjaan_ayah || '',
        mati_nama_jenazah: surat?.mati_nama_jenazah || '',
        mati_tempat_lahir: surat?.mati_tempat_lahir || '',
        mati_tanggal_lahir: surat?.mati_tanggal_lahir
          ? String(surat.mati_tanggal_lahir).slice(0, 10)
          : '',
        mati_jenis_kelamin: surat?.mati_jenis_kelamin || '',
        mati_pekerjaan: surat?.mati_pekerjaan || '',
        mati_alamat_jenazah: surat?.mati_alamat_jenazah || '',
        mati_agama: surat?.mati_agama || '',
        mati_hari_kematian: surat?.mati_hari_kematian || '',
        mati_tanggal_kematian: surat?.mati_tanggal_kematian
          ? String(surat.mati_tanggal_kematian).slice(0, 10)
          : '',
        mati_jam_kematian: surat?.mati_jam_kematian || '',
        mati_sebab: surat?.mati_sebab || '',
        mati_tempat_kematian: surat?.mati_tempat_kematian || '',
      })

      const suratId = surat?.id
      if (suratId) {
        if (surat?.dokumen_ktp) loadDokumenPreview(suratId, 'ktp')
        else if (surat?.dokumen_kk) loadDokumenPreview(suratId, 'kk')
      }
    } catch (err) {
      console.error('Gagal memuat detail surat', err)
      setDetailError(formatAdminApiError(err, 'Memuat detail surat'))
    } finally {
      setDetailLoading(false)
    }
  }

  async function saveDraft() {
    const suratId = detailData?.surat?.id
    if (!suratId) return

    setDraftSaving(true)
    setDraftMsg('')
    setErrorSurat('')
    setSuccessSurat('')
    setSuccessTone('ok')
    try {
      await api.put(`/surat/${suratId}/admin-draft`, {
        jenis_surat: draftForm.jenis_surat,
        keperluan: draftForm.keperluan,
        ...(draftForm.jenis_surat === JENIS_SKU
          ? {
              jenis_usaha: draftForm.jenis_usaha.trim(),
              lama_usaha: draftForm.lama_usaha.trim(),
            }
          : {}),
        ...(draftForm.jenis_surat === JENIS_LAHIR
          ? {
              lahir_hari: draftForm.lahir_hari.trim(),
              lahir_tanggal: draftForm.lahir_tanggal,
              lahir_di: draftForm.lahir_di.trim(),
              lahir_nama_anak: draftForm.lahir_nama_anak.trim(),
              lahir_jenis_kelamin_anak: draftForm.lahir_jenis_kelamin_anak.trim(),
              lahir_nama_ibu: draftForm.lahir_nama_ibu.trim(),
              lahir_umur_ibu: draftForm.lahir_umur_ibu.trim(),
              lahir_pekerjaan_ibu: draftForm.lahir_pekerjaan_ibu.trim(),
              lahir_alamat: draftForm.lahir_alamat.trim(),
              lahir_nama_ayah: draftForm.lahir_nama_ayah.trim(),
              lahir_umur_ayah: draftForm.lahir_umur_ayah.trim(),
              lahir_pekerjaan_ayah: draftForm.lahir_pekerjaan_ayah.trim(),
            }
          : {}),
        ...(draftForm.jenis_surat === JENIS_MATI
          ? {
              mati_nama_jenazah: draftForm.mati_nama_jenazah.trim(),
              mati_tempat_lahir: draftForm.mati_tempat_lahir.trim(),
              mati_tanggal_lahir: draftForm.mati_tanggal_lahir,
              mati_jenis_kelamin: draftForm.mati_jenis_kelamin.trim(),
              mati_pekerjaan: draftForm.mati_pekerjaan.trim(),
              mati_alamat_jenazah: draftForm.mati_alamat_jenazah.trim(),
              mati_agama: draftForm.mati_agama.trim(),
              mati_hari_kematian: draftForm.mati_hari_kematian.trim(),
              mati_tanggal_kematian: draftForm.mati_tanggal_kematian,
              mati_jam_kematian: draftForm.mati_jam_kematian.trim(),
              mati_sebab: draftForm.mati_sebab.trim(),
              mati_tempat_kematian: draftForm.mati_tempat_kematian.trim(),
            }
          : {}),
      })
      setDraftMsg('Draft berhasil disimpan.')
      setSuccessTone('ok')
      setSuccessSurat('Draft surat berhasil disimpan.')
      const refreshed = await api.get(`/surat/admin/${suratId}`)
      setDetailData(refreshed.data)
      scrollToTop()
    } catch (err) {
      console.error('Gagal simpan draft', err)
      setDraftMsg(formatAdminApiError(err, 'Menyimpan draft'))
      setErrorSurat(formatAdminApiError(err, 'Menyimpan draft'))
      scrollToTop()
    } finally {
      setDraftSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Pengajuan Surat</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Klik tab untuk memfilter status, lalu buka Detail/Proses untuk verifikasi,
            revisi, atau penerbitan surat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadSuratList({ notifyOnSuccess: true })}
            disabled={loadingSurat}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
          >
            {loadingSurat ? 'Memuat...' : 'Muat Ulang'}
          </button>
        </div>
      </div>

      <AdminErrorBanner message={errorSurat} />
      <AdminSuccessBanner message={successSurat} tone={successTone} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-8">
          <input
            value={filter.q}
            onChange={(e) => setFilter((p) => ({ ...p, q: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Cari berdasarkan NIK atau nama..."
          />
        </div>
        <div className="md:col-span-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setSuratListPage(1)
              loadSuratList({ tabKey: activeTab, q: filter.q })
            }}
            disabled={loadingSurat}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 flex-1 md:flex-none"
          >
            Cari
          </button>
          <button
            type="button"
            onClick={() => {
              const reset = { q: '' }
              setFilter(reset)
              setSuratListPage(1)
              loadSuratList({ tabKey: activeTab, q: '' })
            }}
            disabled={loadingSurat}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 flex-1 md:flex-none"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 flex-wrap">
        <button
          type="button"
          disabled={loadingSurat || suratList.length === 0}
          onClick={() =>
            setSelectedIds((prev) =>
              prev.length === suratList.length ? [] : suratList.map((it) => String(it.id)),
            )
          }
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          {selectedIds.length === suratList.length && suratList.length > 0
            ? 'Batal Pilih Semua'
            : 'Pilih Semua'}
        </button>
        <button
          type="button"
          disabled={loadingSurat || processingId === 'bulk-delete' || selectedIds.length === 0}
          onClick={handleDeleteSelected}
          className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
        >
          Hapus Terpilih ({selectedIds.length})
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TAB_ITEMS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors min-w-0 ${
              activeTab === t.key
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Mobile: kartu per pengajuan */}
      <div className="space-y-3 md:hidden">
        {loadingSurat ? (
          <p className="text-sm text-slate-500 px-2">Memuat pengajuan surat...</p>
        ) : suratList.length === 0 ? (
          <p className="text-sm text-slate-500 px-2">Tidak ada pengajuan pada filter ini.</p>
        ) : (
          suratPageItems.map((item, index) => (
            <div
              key={item.id}
              className="border border-slate-200 rounded-xl p-3 space-y-2 bg-white"
            >
              <div className="flex items-start justify-between gap-2">
                <label className="pt-0.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(String(item.id))}
                    onChange={(e) => {
                      const id = String(item.id)
                      setSelectedIds((prev) =>
                        e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                      )
                    }}
                  />
                </label>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">
                    #
                    {(Math.min(suratListPage, suratTotalPages) - 1) * SURAT_PAGE_SIZE +
                      index +
                      1}
                  </p>
                  <p className="font-semibold text-slate-900 break-words">{item.nama_pemohon}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{item.jenis_surat}</p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase flex-shrink-0 ${getStatusBadgeClass(
                    item.status,
                  )}`}
                >
                  {getStatusLabel(item.status)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {new Date(item.created_at).toLocaleDateString('id-ID')}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openDetail(item.id)}
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Detail / Proses
                </button>
                <button
                  type="button"
                  disabled={processingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  className="px-3 py-2 text-xs rounded-lg border border-rose-200 text-rose-700 font-bold hover:bg-rose-50 disabled:opacity-60"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop: tabel */}
      <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead className="bg-slate-50">
            <tr>
              {[
                'Pilih',
                'No',
                'Nama Pemohon',
                'Jenis Surat',
                'Tanggal Pengajuan',
                'Status',
                'Aksi',
              ].map((head) => (
                <th
                  key={head}
                  className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loadingSurat ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-sm text-slate-500">
                  Memuat pengajuan surat...
                </td>
              </tr>
            ) : suratList.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-sm text-slate-500">
                  Tidak ada pengajuan pada filter ini.
                </td>
              </tr>
            ) : (
              suratPageItems.map((item, index) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(String(item.id))}
                      onChange={(e) => {
                        const id = String(item.id)
                        setSelectedIds((prev) =>
                          e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                        )
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 text-sm font-medium">
                    {(Math.min(suratListPage, suratTotalPages) - 1) * SURAT_PAGE_SIZE +
                      index +
                      1}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold">{item.nama_pemohon}</td>
                  <td className="px-4 py-3 text-sm">{item.jenis_surat}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">
                    {new Date(item.created_at).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${getStatusBadgeClass(
                        item.status,
                      )}`}
                    >
                      {getStatusLabel(item.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openDetail(item.id)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                      >
                        Detail / Proses
                      </button>
                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-rose-200 text-rose-700 font-bold hover:bg-rose-50 disabled:opacity-60"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {suratList.length > SURAT_PAGE_SIZE ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500 tabular-nums">
            Menampilkan{' '}
            {(Math.min(suratListPage, suratTotalPages) - 1) * SURAT_PAGE_SIZE + 1}–
            {Math.min(
              Math.min(suratListPage, suratTotalPages) * SURAT_PAGE_SIZE,
              suratList.length,
            )}{' '}
            dari {suratList.length}
          </p>
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              type="button"
              disabled={Math.min(suratListPage, suratTotalPages) <= 1 || loadingSurat}
              onClick={() => setSuratListPage((p) => Math.max(1, p - 1))}
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Kembali
            </button>
            <span className="text-xs text-slate-600 tabular-nums px-1">
              {Math.min(suratListPage, suratTotalPages)} / {suratTotalPages}
            </span>
            <button
              type="button"
              disabled={Math.min(suratListPage, suratTotalPages) >= suratTotalPages || loadingSurat}
              onClick={() => setSuratListPage((p) => Math.min(suratTotalPages, p + 1))}
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Lanjut
            </button>
          </div>
        </div>
      ) : null}

      {/* Modal Detail/Proses */}
      {detailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setDetailOpen(false)}
            aria-hidden="true"
          />
          <div className="relative bg-white w-[min(980px,96vw)] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 shadow-2xl mx-2">
            <div className="p-3 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sticky top-0 bg-white z-10">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 font-semibold">Detail / Proses Pengajuan</p>
                <h4 className="text-base sm:text-lg font-bold text-slate-900 break-words">
                  {detailData?.surat?.nomor_pengajuan || '-'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-50 text-slate-500"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
              {detailLoading ? (
                <div className="text-sm text-slate-500">Memuat detail...</div>
              ) : detailError ? (
                <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-4 py-3 rounded-lg">
                  {detailError}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                      <p className="text-xs text-slate-500 font-bold uppercase">Pemohon</p>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {detailData?.surat?.nama || '-'}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        NIK:{' '}
                        <span className="font-mono">{detailData?.surat?.nik || '-'}</span>
                      </p>
                      {detailData?.surat?.jenis_surat === JENIS_SKU &&
                      (detailData?.surat?.jenis_usaha || detailData?.surat?.lama_usaha) ? (
                        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700 space-y-1">
                          <p>
                            <span className="font-semibold">Jenis usaha:</span>{' '}
                            {detailData.surat.jenis_usaha || '—'}
                          </p>
                          <p>
                            <span className="font-semibold">Lama usaha:</span>{' '}
                            {detailData.surat.lama_usaha || '—'}
                          </p>
                        </div>
                      ) : null}
                      {detailData?.surat?.jenis_surat === JENIS_LAHIR &&
                      detailData?.surat?.lahir_nama_anak ? (
                        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700 space-y-1">
                          <p className="font-bold text-slate-800">Data kelahiran</p>
                          <p>
                            <span className="font-semibold">Anak:</span>{' '}
                            {detailData.surat.lahir_nama_anak}
                          </p>
                          <p>
                            <span className="font-semibold">Jenis kelamin anak:</span>{' '}
                            {detailData.surat.lahir_jenis_kelamin_anak || '—'}
                          </p>
                          <p>
                            <span className="font-semibold">Hari / tgl:</span>{' '}
                            {detailData.surat.lahir_hari} — {detailData.surat.lahir_tanggal || '—'}
                          </p>
                          <p>
                            <span className="font-semibold">Di:</span> {detailData.surat.lahir_di}
                          </p>
                          <p>
                            <span className="font-semibold">Ibu:</span> {detailData.surat.lahir_nama_ibu}{' '}
                            (umur {detailData.surat.lahir_umur_ibu}, {detailData.surat.lahir_pekerjaan_ibu})
                          </p>
                          <p>
                            <span className="font-semibold">Alamat:</span>{' '}
                            {detailData.surat.lahir_alamat}
                          </p>
                          <p>
                            <span className="font-semibold">Ayah:</span> {detailData.surat.lahir_nama_ayah}{' '}
                            (umur {detailData.surat.lahir_umur_ayah}, {detailData.surat.lahir_pekerjaan_ayah})
                          </p>
                        </div>
                      ) : null}
                      {detailData?.surat?.jenis_surat === JENIS_MATI &&
                      detailData?.surat?.mati_nama_jenazah ? (
                        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700 space-y-1">
                          <p className="font-bold text-slate-800">Data kematian</p>
                          <p>
                            <span className="font-semibold">Jenazah:</span>{' '}
                            {detailData.surat.mati_nama_jenazah}
                          </p>
                          <p>
                            <span className="font-semibold">TTL:</span>{' '}
                            {detailData.surat.mati_tempat_lahir},{' '}
                            {detailData.surat.mati_tanggal_lahir || '—'}
                          </p>
                          <p>
                            <span className="font-semibold">JK / Agama:</span>{' '}
                            {detailData.surat.mati_jenis_kelamin} — {detailData.surat.mati_agama}
                          </p>
                          <p>
                            <span className="font-semibold">Pekerjaan:</span>{' '}
                            {detailData.surat.mati_pekerjaan || '—'}
                          </p>
                          <p>
                            <span className="font-semibold">Alamat:</span>{' '}
                            {detailData.surat.mati_alamat_jenazah}
                          </p>
                          <p>
                            <span className="font-semibold">Meninggal:</span>{' '}
                            {detailData.surat.mati_hari_kematian},{' '}
                            {detailData.surat.mati_tanggal_kematian || '—'} jam{' '}
                            {detailData.surat.mati_jam_kematian}
                          </p>
                          <p>
                            <span className="font-semibold">Sebab / tempat:</span>{' '}
                            {detailData.surat.mati_sebab} — {detailData.surat.mati_tempat_kematian}
                          </p>
                          <p>
                            <span className="font-semibold">Yang menerangkan (pemohon):</span>{' '}
                            {detailData.surat.nama}
                          </p>
                        </div>
                      ) : null}
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                      <p className="text-xs text-slate-500 font-bold uppercase">Status</p>
                      <div className="mt-2">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase ${getStatusBadgeClass(
                            detailData?.surat?.status,
                          )}`}
                        >
                          {getStatusLabel(detailData?.surat?.status)}
                        </span>
                      </div>
                      {detailData?.surat?.catatan_admin && (
                        <div className="mt-3 text-xs text-slate-600">
                          <p className="font-bold text-slate-700">Catatan Admin</p>
                          <p className="mt-1 whitespace-pre-wrap">{detailData.surat.catatan_admin}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dokumen (aman via endpoint terproteksi) */}
                  <section className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 bg-white border-b border-slate-100">
                      <h5 className="font-bold text-slate-900">Dokumen Pendukung</h5>
                      <p className="text-xs text-slate-500">
                        Dokumen hanya bisa dibuka oleh admin/pemilik pengajuan.
                      </p>
                    </div>
                    <div className="p-4 sm:p-5">
                      {!preferredDocKind ? (
                        <div className="p-4 text-sm text-slate-500 border border-slate-200 rounded-xl">
                          Dokumen tidak tersedia.
                        </div>
                      ) : (() => {
                        const kind = preferredDocKind
                        const st = docPreview[kind]
                        const isPdf = (st.contentType || '').includes('pdf')
                        const isImage = (st.contentType || '').startsWith('image/')
                        return (
                          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                              <p className="text-sm font-bold text-slate-900">
                                Dokumen Pendukung
                              </p>
                              <button
                                type="button"
                                disabled={st.loading}
                                onClick={() => {
                                  const suratId = detailData?.surat?.id
                                  if (!suratId) return
                                  loadDokumenPreview(suratId, kind)
                                }}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-white disabled:opacity-60"
                              >
                                {st.loading ? 'Memuat...' : 'Muat Ulang'}
                              </button>
                            </div>

                            {st.error ? (
                              <div className="p-4 text-sm text-rose-600 bg-rose-50">
                                {st.error}
                              </div>
                            ) : st.url ? (
                              <div className="bg-white">
                                {isImage ? (
                                  <img
                                    src={st.url}
                                    alt="Dokumen pendukung"
                                    className="w-full max-h-[520px] object-contain bg-white"
                                  />
                                ) : isPdf ? (
                                  <iframe
                                    title="Dokumen pendukung"
                                    src={st.url}
                                    className="w-full h-[520px] bg-white"
                                  />
                                ) : (
                                  <div className="p-4 text-sm text-slate-600">
                                    Preview tidak tersedia untuk tipe file ini.
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="p-4 text-sm text-slate-500">
                                Memuat preview dokumen...
                              </div>
                            )}
                          </div>
                        )
                      })()}
                    </div>
                  </section>

                  {/* Edit Draft */}
                  <section className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 bg-white border-b border-slate-100">
                      <h5 className="font-bold text-slate-900">Edit Draft Surat</h5>
                      <p className="text-xs text-slate-500">
                        Admin dapat koreksi jenis surat / keperluan sebelum diterbitkan.
                      </p>
                    </div>
                    <div className="p-4 sm:p-5 space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Jenis Surat</label>
                        <input
                          value={draftForm.jenis_surat}
                          onChange={(e) => {
                            const v = e.target.value
                            setDraftForm((p) => ({
                              ...p,
                              jenis_surat: v,
                              ...(v !== JENIS_SKU ? { jenis_usaha: '', lama_usaha: '' } : {}),
                              ...(v !== JENIS_LAHIR ? { ...EMPTY_LAHIR_DRAFT } : {}),
                              ...(v !== JENIS_MATI ? { ...EMPTY_MATI_DRAFT } : {}),
                            }))
                          }}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                          placeholder="Contoh: Surat Keterangan Domisili"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Keperluan</label>
                        <textarea
                          rows={4}
                          value={draftForm.keperluan}
                          onChange={(e) =>
                            setDraftForm((p) => ({
                              ...p,
                              keperluan: e.target.value,
                            }))
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                          placeholder="Koreksi keperluan bila ada typo..."
                        />
                      </div>
                      {draftForm.jenis_surat === JENIS_SKU ? (
                        <>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">
                              Jenis usaha (SKU)
                            </label>
                            <input
                              value={draftForm.jenis_usaha}
                              onChange={(e) =>
                                setDraftForm((p) => ({
                                  ...p,
                                  jenis_usaha: e.target.value,
                                }))
                              }
                              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                              placeholder="Contoh: Warung kelontong"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">
                              Lama usaha (SKU)
                            </label>
                            <input
                              value={draftForm.lama_usaha}
                              onChange={(e) =>
                                setDraftForm((p) => ({
                                  ...p,
                                  lama_usaha: e.target.value,
                                }))
                              }
                              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                              placeholder="Contoh: 5 tahun"
                            />
                          </div>
                        </>
                      ) : null}
                      {draftForm.jenis_surat === JENIS_LAHIR ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-sky-100">
                          <p className="text-xs font-bold text-sky-900 sm:col-span-2">
                            Data kelahiran
                          </p>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Hari</label>
                            <input
                              value={draftForm.lahir_hari}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_hari: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Tgl lahir anak</label>
                            <input
                              type="date"
                              value={draftForm.lahir_tanggal}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_tanggal: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Di (tempat)</label>
                            <input
                              value={draftForm.lahir_di}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_di: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Nama anak</label>
                            <input
                              value={draftForm.lahir_nama_anak}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_nama_anak: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">
                              Jenis kelamin anak
                            </label>
                            <select
                              value={draftForm.lahir_jenis_kelamin_anak}
                              onChange={(e) =>
                                setDraftForm((p) => ({
                                  ...p,
                                  lahir_jenis_kelamin_anak: e.target.value,
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white"
                            >
                              <option value="">Pilih jenis kelamin</option>
                              <option value="Laki-laki">Laki-laki</option>
                              <option value="Perempuan">Perempuan</option>
                            </select>
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Nama ibu</label>
                            <input
                              value={draftForm.lahir_nama_ibu}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_nama_ibu: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Umur ibu</label>
                            <input
                              value={draftForm.lahir_umur_ibu}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_umur_ibu: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Pekerjaan ibu</label>
                            <input
                              value={draftForm.lahir_pekerjaan_ibu}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_pekerjaan_ibu: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Alamat</label>
                            <textarea
                              rows={2}
                              value={draftForm.lahir_alamat}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_alamat: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Nama ayah</label>
                            <input
                              value={draftForm.lahir_nama_ayah}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_nama_ayah: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Umur ayah</label>
                            <input
                              value={draftForm.lahir_umur_ayah}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_umur_ayah: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Pekerjaan ayah</label>
                            <input
                              value={draftForm.lahir_pekerjaan_ayah}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, lahir_pekerjaan_ayah: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                        </div>
                      ) : null}
                      {draftForm.jenis_surat === JENIS_MATI ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-violet-100">
                          <p className="text-xs font-bold text-violet-900 sm:col-span-2">
                            Data kematian
                          </p>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Nama jenazah</label>
                            <input
                              value={draftForm.mati_nama_jenazah}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_nama_jenazah: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Tempat lahir</label>
                            <input
                              value={draftForm.mati_tempat_lahir}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_tempat_lahir: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Tgl lahir</label>
                            <input
                              type="date"
                              value={draftForm.mati_tanggal_lahir}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_tanggal_lahir: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Jenis kelamin</label>
                            <select
                              value={draftForm.mati_jenis_kelamin}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_jenis_kelamin: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white"
                            >
                              <option value="">Pilih</option>
                              <option value="Laki-laki">Laki-laki</option>
                              <option value="Perempuan">Perempuan</option>
                            </select>
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Pekerjaan</label>
                            <input
                              value={draftForm.mati_pekerjaan}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_pekerjaan: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Alamat jenazah</label>
                            <textarea
                              rows={2}
                              value={draftForm.mati_alamat_jenazah}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_alamat_jenazah: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Agama</label>
                            <input
                              value={draftForm.mati_agama}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_agama: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Hari</label>
                            <input
                              value={draftForm.mati_hari_kematian}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_hari_kematian: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Tgl meninggal</label>
                            <input
                              type="date"
                              value={draftForm.mati_tanggal_kematian}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_tanggal_kematian: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Jam</label>
                            <input
                              value={draftForm.mati_jam_kematian}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_jam_kematian: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Sebab</label>
                            <input
                              value={draftForm.mati_sebab}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_sebab: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-700">Tempat kematian</label>
                            <input
                              value={draftForm.mati_tempat_kematian}
                              onChange={(e) =>
                                setDraftForm((p) => ({ ...p, mati_tempat_kematian: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                          <p className="text-[11px] text-slate-500 sm:col-span-2">
                            Yang menerangkan di PDF: nama pemohon ({detailData?.surat?.nama || '—'})
                          </p>
                        </div>
                      ) : null}
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={saveDraft}
                          disabled={draftSaving}
                          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
                        >
                          {draftSaving ? 'Menyimpan...' : 'Simpan Draft'}
                        </button>
                        {draftMsg && <p className="text-xs text-slate-600">{draftMsg}</p>}
                      </div>
                    </div>
                  </section>

                  {/* Keputusan */}
                  <section className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 bg-white border-b border-slate-100">
                      <h5 className="font-bold text-slate-900">Keputusan</h5>
                      <p className="text-xs text-slate-500">
                        Pilih tindakan akhir untuk pengajuan ini.
                      </p>
                    </div>
                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const suratId = detailData?.surat?.id
                          if (!suratId) return
                          await handleAdminReject(suratId)
                          setDetailOpen(false)
                        }}
                        disabled={processingId === detailData?.surat?.id}
                        className="px-4 py-3 rounded-2xl bg-rose-50 text-rose-700 text-sm font-bold border border-rose-200 hover:bg-rose-100 disabled:opacity-60"
                      >
                        ❌ Tolak Pengajuan
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const suratId = detailData?.surat?.id
                          if (!suratId) return
                          await handleVerify(suratId)
                          setDetailOpen(false)
                        }}
                        disabled={processingId === detailData?.surat?.id}
                        className="px-4 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60"
                        title="Setujui & terbitkan surat"
                      >
                        ✅ Setujui & Terbitkan Surat
                      </button>
                    </div>
                  </section>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => setDetailOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Tutup
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RequestsPage


