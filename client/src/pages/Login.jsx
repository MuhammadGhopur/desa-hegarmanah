import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import api from '../services/api.js'
import { setAuth } from '../services/auth.js'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lupaPasswordInfo, setLupaPasswordInfo] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/auth/login', { identifier, password })
      const user = res.data.user
      setAuth(null, user)

      const from = location.state?.from

      if (user.role === 'admin') {
        navigate(from || '/admin', { replace: true })
      } else {
        const status = user.verification_status || 'unverified'
        if (status === 'verified') {
          const isRestrictedPath =
            typeof from === 'string' && from.startsWith('/admin')
          const target = isRestrictedPath
            ? '/pengajuan-surat'
            : from || '/pengajuan-surat'
          navigate(target, { replace: true })
        } else if (status === 'rejected') {
          navigate('/user/profile', { replace: true, state: { rejected: true, reason: user.verification_reason } })
        } else {
          // unverified atau pending_verification
          navigate('/user/profile', { replace: true })
        }
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-background-light">
      <div className="w-full max-w-[520px] px-6 py-12">
        {/* Login Card */}
        <div className="bg-white rounded-xl shadow-xl border border-slate-100 p-8 md:p-10">
          <div className="text-center mb-4">
            <h1 className="text-3xl font-bold text-slate-900 mb-3">Login</h1>
            <p className="text-slate-500 text-sm leading-relaxed">
              Masuk untuk mengajukan surat dan memantau status permohonan Anda
              secara digital.
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* NIK / Email Field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                NIK / Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl">
                  person
                </span>
                <input
                  type="text"
                  placeholder="Masukkan NIK atau email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl">
                  lock
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-xl">
                    visibility
                  </span>
                </button>
              </div>
            </div>

            {error ? (
              <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-4 py-3 rounded-lg">
                {error}
              </div>
            ) : null}

            {/* Options Row */}
            <div className="space-y-2 py-1">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors">
                    Ingat Saya
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setLupaPasswordInfo((v) => !v)}
                  className="text-sm font-semibold text-primary hover:underline underline-offset-4"
                >
                  Lupa password?
                </button>
              </div>
              {lupaPasswordInfo ? (
                <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 leading-relaxed">
                  <p className="font-semibold">Reset password tidak tersedia di portal.</p>
                  <p className="mt-1 text-amber-800">
                    Silakan hubungi <span className="font-semibold">admin desa</span> untuk
                    bantuan pengaturan ulang kata sandi akun Anda.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white py-4 rounded-lg font-bold text-lg hover:shadow-lg hover:shadow-primary/30 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          {/* Divider & Register Section */}
          <div className="mt-10">
            <div className="relative mb-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-4 text-sm text-slate-500 font-medium">
                  Belum punya akun?
                </span>
              </div>
            </div>
            <Link to="/daftar">
              <button className="w-full border-2 border-primary text-primary py-3.5 rounded-lg font-bold hover:bg-primary/5 active:scale-[0.98] transition-all">
                Daftar Sekarang
              </button>
            </Link>
          </div>

    
        </div>
      </div>
    </div>
  )
}

export default Login



