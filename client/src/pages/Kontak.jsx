import SectionTitle from '../components/ui/SectionTitle.jsx'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'

function Kontak() {
  return (
    <div className="max-w-7xl mx-auto py-8 sm:py-12">
      <SectionTitle
        title="Kontak & Pengaduan"
        subtitle="Sampaikan saran, masukan, maupun pengaduan Anda kepada Pemerintah Desa."
      />

      <Card>
        <form className="space-y-3 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama
            </label>
            <input
              type="text"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder="Nama lengkap"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nomor HP
            </label>
            <input
              type="tel"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder="08xxxxxxxxxx"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Pesan
            </label>
            <textarea
              rows="3"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder="Tulis saran atau pengaduan Anda di sini..."
            />
          </div>
          <Button type="submit">Kirim Pesan</Button>
        </form>
      </Card>
    </div>
  )
}

export default Kontak


