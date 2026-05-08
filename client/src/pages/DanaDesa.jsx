import SectionTitle from '../components/ui/SectionTitle.jsx'
import Card from '../components/ui/Card.jsx'

function DanaDesa() {
  return (
    <div className="max-w-7xl mx-auto py-8 sm:py-12">
      <SectionTitle
        title="Dana Desa"
        subtitle="Informasi anggaran dan realisasi penggunaan dana desa."
      />

      <Card>
        <p className="text-sm text-slate-600">
          Halaman ini menampilkan ringkasan perencanaan, pelaksanaan, serta
          realisasi Dana Desa yang disajikan dalam tabel dan grafik.
        </p>
      </Card>
    </div>
  )
}

export default DanaDesa


