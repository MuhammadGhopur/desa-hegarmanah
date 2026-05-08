import { Link } from 'react-router-dom'

import { getUser, isAuthenticated } from '../services/auth.js'

const JENIS_SURAT = [
  'Surat Keterangan Domisili',
  'Surat Keterangan Usaha (SKU)',
  'Surat Keterangan Tidak Mampu (SKTM)',
  'Surat Keterangan Belum Menikah',
  'Surat Keterangan Miskin',
  'Surat Keterangan Lahir',
  'Surat Keterangan Kematian',
  'Surat Pengantar Keterangan Baik',
]

function Layanan() {
  const isLoggedIn = isAuthenticated()
  const user = getUser()

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 md:py-12">
      {/* Heading */}
      <div className="text-center mb-6 md:mb-10">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 mb-3">
          Layanan Pengajuan Surat <span className="text-primary">Online</span>
        </h1>
        <p className="text-slate-600 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
          Portal layanan administrasi Desa Hegarmanah untuk pengajuan surat secara
          online. Praktis, transparan, dan statusnya bisa dipantau kapan saja.
        </p>
      </div>

      {/* Status: Sudah Login */}
      {isLoggedIn ? (
        <div className="space-y-8">
          <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
            <div className="p-6 md:p-10 flex flex-col gap-6 md:gap-8 md:flex-row md:items-center">
              <div className="flex-1">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-4">
                  <span className="material-symbols-outlined text-base">verified_user</span>
                  Akun Terverifikasi
                </div>
                <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 mb-2">
                  Selamat datang, {user?.nama || 'Warga'}.
                </h2>
                <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                  Anda dapat mengajukan surat keterangan secara online. Lengkapi data
                  dan unggah dokumen yang diperlukan. Status pengajuan dapat dipantau
                  kapan saja di portal layanan Anda.
                </p>
              </div>
              <div className="w-full md:w-auto md:min-w-[280px]">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-2xl">edit_document</span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                        Aksi Utama
                      </p>
                      <p className="text-base font-bold text-slate-900">
                        Ajukan Surat Sekarang
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Masuk ke portal layanan untuk mengisi formulir pengajuan surat
                    dan memantau riwayat permohonan.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <Link
                      to="/pengajuan-surat"
                      className="inline-flex items-center justify-center w-full px-6 py-3.5 rounded-xl bg-primary text-white text-sm font-bold shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all"
                    >
                      <span className="mr-1.5">Buka Portal Pengajuan</span>
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </Link>
                    <Link
                      to="/user/profile"
                      className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-all"
                    >
                      Kelola Profil
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Status: Belum Login */
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
          <div className="p-6 md:p-10 flex flex-col gap-6 md:gap-8 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold mb-4">
                <span className="material-symbols-outlined text-base">lock</span>
                Login Diperlukan
              </div>
              <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 mb-3">
                Ajukan surat desa secara online (perlu login)
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed mb-4">
                Demi keamanan data kependudukan dan kelancaran verifikasi, pengajuan
                surat hanya bisa dilakukan oleh warga yang terdaftar dan sudah masuk
                ke sistem.
              </p>
              <ul className="text-sm text-slate-600 space-y-2 mb-4 list-none">
                <li className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-primary text-lg shrink-0">check_circle</span>
                  Pengajuan dilakukan di portal setelah login, lalu data diverifikasi oleh admin desa.
                </li>
                <li className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-primary text-lg shrink-0">check_circle</span>
                  Anda bisa melihat riwayat dan status pengajuan (diajukan, diproses, revisi, disetujui/ditolak).
                </li>
                <li className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-primary text-lg shrink-0">check_circle</span>
                  Siapkan dokumen pendukung (KTP/KK) agar proses verifikasi lebih cepat.
                </li>
              </ul>
              <p className="text-xs text-slate-500">
                Belum punya akun? Daftar dulu, lengkapi profil, lalu tunggu verifikasi admin.
              </p>
            </div>
            <div className="w-full md:w-auto md:min-w-[280px]">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-6 flex flex-col gap-3">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl">login</span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                      Mulai Pengajuan
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      Masuk ke Akun Anda
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Setelah login, Anda akan diarahkan ke portal pengajuan untuk
                  memilih jenis surat, mengisi keperluan, dan mengunggah dokumen.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <Link
                    to="/login"
                    state={{ from: '/pengajuan-surat' }}
                    className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all"
                  >
                    <span className="mr-1.5">Login untuk Mengajukan Surat</span>
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </Link>
                  <Link
                    to="/daftar"
                    className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-all"
                  >
                    Daftar Akun Baru
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info: Jenis Surat & Alur */}
      <div className="mt-8 md:mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">description</span>
            Jenis Surat yang Dapat Diajukan
          </h3>
          <ul className="space-y-2 text-sm text-slate-600">
            {JENIS_SURAT.map((jenis) => (
              <li key={jenis} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                {jenis}
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 mt-4">
            Jenis surat lain dapat ditanyakan kepada admin desa.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">route</span>
            Alur Pengajuan
          </h3>
          <ol className="space-y-4 text-sm text-slate-600">
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">1</span>
              <div>
                <span className="font-semibold text-slate-800">Login & Lengkapi Data</span> — Pastikan profil Anda lengkap (NIK, KK, alamat, dll).
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">2</span>
              <div>
                <span className="font-semibold text-slate-800">Ajukan Permohonan</span> — Pilih jenis surat, isi keperluan, dan unggah dokumen pendukung.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">3</span>
              <div>
                <span className="font-semibold text-slate-800">Verifikasi Admin</span> — Admin akan memverifikasi berkas dan memproses permohonan Anda.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">4</span>
              <div>
                <span className="font-semibold text-slate-800">Ambil Surat</span> — Setelah disetujui, surat dapat diambil di kantor desa atau sesuai kebijakan setempat.
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}

export default Layanan
