import SectionTitle from '../components/ui/SectionTitle.jsx'
import Card from '../components/ui/Card.jsx'

function Potensi() {
  return (
    <div className="max-w-7xl mx-auto py-8 sm:py-12">
      <SectionTitle
        title="Potensi Desa"
        subtitle="Potensi sumber daya alam, manusia, dan ekonomi di Desa Hegarmanah."
      />

      <Card>
        <p className="text-sm text-slate-600">
          Halaman ini akan menampilkan potensi unggulan desa seperti pertanian,
          pariwisata, UMKM, dan potensi lainnya yang dapat dikembangkan.
        </p>
      </Card>
    </div>
  )
}

export default Potensi


