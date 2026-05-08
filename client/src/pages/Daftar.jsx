import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import api from '../services/api.js'
import { setAuth } from '../services/auth.js'

function Daftar() {
  const navigate = useNavigate()

  const [nik, setNik] = useState('')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [noHp, setNoHp] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [terms, setTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!terms) {
      setError('Anda harus menyetujui syarat & ketentuan.')
      return
    }
    if (password !== confirm) {
      setError('Konfirmasi kata sandi tidak sama.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/register', {
        nik,
        nama,
        email,
        no_hp: noHp,
        password,
      })
      setAuth(null, res.data.user)
      setSuccess('Pendaftaran berhasil. Silakan lengkapi profil dan upload foto KTP.')
      navigate('/user/profile', { replace: true })
    } catch (err) {
      const msg = err?.response?.data?.message || 'Pendaftaran gagal'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center bg-background-light">
      <div className="w-full max-w-[520px] bg-white p-8 rounded-xl shadow-sm border border-primary/5">
        {/* Title & Subtitle */}
        <div className="text-center mb-8">
          <h1 className="text-slate-900 text-[32px] font-bold leading-tight mb-2">
            Daftar <span className="text-primary">Akun</span>
          </h1>
          <p className="text-slate-500 text-sm">
            Lengkapi formulir di bawah untuk bergabung dengan layanan portal
            desa digital.
          </p>
        </div>

        {/* Registration Form */}
        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          {/* NIK Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-700 text-sm font-semibold">NIK</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                id_card
              </span>
              <input
                type="text"
                placeholder="16 digit NIK sesuai KTP"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
              />
            </div>
          </div>

          {/* Nama Lengkap Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-700 text-sm font-semibold">
              Nama Lengkap
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                person
              </span>
              <input
                type="text"
                placeholder="Masukkan nama lengkap"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
              />
            </div>
          </div>

          {/* Email Field (opsional) */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-700 text-sm font-semibold">
              Alamat Email <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                mail
              </span>
              <input
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
              />
            </div>
          </div>

          {/* No HP Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-700 text-sm font-semibold">
              No. HP (WhatsApp)
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                phone_iphone
              </span>
              <input
                type="tel"
                placeholder="0812xxxxxx"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-700 text-sm font-semibold">
              Kata Sandi
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                lock
              </span>
              <input
                type="password"
                placeholder="Min. 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-11 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
              />
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px] cursor-pointer">
                visibility
              </span>
            </div>
          </div>

          {/* Confirm Password Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-700 text-sm font-semibold">
              Konfirmasi Kata Sandi
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                lock_reset
              </span>
              <input
                type="password"
                placeholder="Ulangi kata sandi"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
              />
            </div>
          </div>

          {/* Terms and Conditions Checkbox */}
          <div className="flex items-start gap-3 mt-2">
            <input
              id="terms"
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              className="mt-1 w-4 h-4 rounded text-primary border-slate-300 focus:ring-primary"
            />
            <label
              htmlFor="terms"
              className="text-xs text-slate-600 leading-tight"
            >
              Saya menyetujui{' '}
              <a href="#" className="text-primary font-semibold hover:underline">
                Syarat &amp; Ketentuan
              </a>{' '}
              serta Kebijakan Privasi yang berlaku di Modern Village.
            </label>
          </div>

          {error ? (
            <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-4 py-3 rounded-lg">
              {error}
            </div>
          ) : null}

          {success ? (
            <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 px-4 py-3 rounded-lg">
              {success}
            </div>
          ) : null}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 rounded-lg transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Memproses...' : 'Daftar Sekarang'}
          </button>
        </form>

        {/* Footer Link */}
        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Sudah punya akun?{' '}
            <Link
              to="/login"
              className="text-primary font-semibold hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Daftar



