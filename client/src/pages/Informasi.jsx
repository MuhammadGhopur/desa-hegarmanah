import SectionTitle from '../components/ui/SectionTitle.jsx'
import Card from '../components/ui/Card.jsx'

function Informasi() {
  return (
    <div className="max-w-7xl mx-auto py-8 sm:py-12">
      <SectionTitle
        title="Informasi & Berita"
        subtitle="Pengumuman resmi, berita kegiatan, dan dokumentasi desa."
      />

      <Card>
        <p className="text-sm text-slate-600">
          Halaman ini akan menampilkan daftar berita dan pengumuman yang dapat
          difilter berdasarkan kategori dan tanggal.
        </p>
      </Card>
    </div>
  )
}

export default Informasi


