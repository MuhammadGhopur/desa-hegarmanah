import { Link } from 'react-router-dom'

function getApiOrigin() {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const trimmed = base.replace(/\/+$/, '')
  return trimmed.replace(/\/api$/i, '') || trimmed
}

function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-background-dark text-slate-400 py-12 md:py-24 mt-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-12 md:mb-16">
          <div className="space-y-6 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-3">
              <img
                src={`${getApiOrigin()}/uploads/desa-profile/logo-desa.png`}
                alt="Logo Desa Hegarmanah"
                className="w-10 h-10 object-contain"
              />
              <h2 className="text-xl font-extrabold tracking-tight text-white">
                Desa<span className="text-rose-600"> Hegarmanah</span>
              </h2>
            </div>
            <p className="text-sm leading-relaxed max-w-xs mx-auto sm:mx-0">
              Pusat informasi dan layanan digital dan informasi resmi masyarakat Desa
              Hegarmanah.
            </p>
            <div className="flex justify-center sm:justify-start gap-4">
              <a
                href="#"
                className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-rose-600 transition-colors"
              >
                <span className="material-symbols-outlined text-white text-lg">
                  public
                </span>
              </a>
              <a
                href="#"
                className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-rose-600 transition-colors"
              >
                <span className="material-symbols-outlined text-white text-lg">
                  mail
                </span>
              </a>
            </div>
          </div>

          <div className="text-center sm:text-left">
            <h4 className="text-white font-bold mb-6">Tautan Cepat</h4>
            <ul className="space-y-4 text-sm">
              <li>
                <a href="#" className="hover:text-rose-600 transition-colors">
                  Beranda
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-rose-600 transition-colors">
                  Profil Desa
                </a>
              </li>
              
            </ul>
          </div>

          <div className="text-center sm:text-left">
            <h4 className="text-white font-bold mb-6">Layanan Publik</h4>
            <ul className="space-y-4 text-sm">
              <li>
                <Link to="/layanan" className="hover:text-rose-600 transition-colors">
                  E-Layanan Mandiri
                </Link>
              </li>
              <li>
                <a href="#" className="hover:text-rose-600 transition-colors">
                  Aspirasi Warga
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-rose-600 transition-colors">
                  Data Statistik
                </a>
              </li>
            </ul>
          </div>

          <div className="text-center sm:text-left">
            <h4 className="text-white font-bold mb-6">Hubungi Kami</h4>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start justify-center sm:justify-start gap-3">
                <span className="material-symbols-outlined text-rose-600 shrink-0">
                  location_on
                </span>
                <span>
                Desa Hegarmanah, Kecamatan Bungbulang, Kabupaten Garut, Jawa Barat 44185
                </span>
              </li>
              <li className="flex items-center justify-center sm:justify-start gap-3">
                <span className="material-symbols-outlined text-rose-600 shrink-0">
                  call
                </span>
                <span>+62 812 3456 7890</span>
              </li>
              <li className="flex items-center justify-center sm:justify-start gap-3">
                <span className="material-symbols-outlined text-rose-600 shrink-0">
                  mail
                </span>
                <a
                  href="mailto:hegarmanahbungbulang13@gmail.com"
                  className="hover:text-rose-600 transition-colors break-all"
                >
                  hegarmanahbungbulang13@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 text-center text-sm">
          <p>
            &copy; {year} Desa Hegarmanah. Seluruh Hak Cipta Dilindungi.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer


