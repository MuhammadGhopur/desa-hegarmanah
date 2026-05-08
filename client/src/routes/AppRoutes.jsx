import { Routes, Route } from 'react-router-dom'

import Home from '../pages/Home.jsx'
import Profile from '../pages/Profile.jsx'
import Lembaga from '../pages/Lembaga.jsx'
import Potensi from '../pages/Potensi.jsx'
import Statistik from '../pages/Statistik.jsx'
import Layanan from '../pages/Layanan.jsx'
import Login from '../pages/Login.jsx'
import Daftar from '../pages/Daftar.jsx'
import VisiMisi from '../pages/VisiMisi.jsx'
import ProfileKepalaDesa from '../pages/ProfileKepalaDesa.jsx'
import Informasi from '../pages/Informasi.jsx'
import Berita from '../pages/Berita.jsx'
import BeritaDetail from '../pages/BeritaDetail.jsx'
import Galeri from '../pages/Galeri.jsx'
import DanaDesa from '../pages/DanaDesa.jsx'
import Kontak from '../pages/Kontak.jsx'
import StrukturOrganisasi from '../pages/StrukturOrganisasi.jsx'
import DataKesehatan from '../pages/DataKesehatan.jsx'
import DataPendidikan from '../pages/DataPendidikan.jsx'
import DataMasjid from '../pages/DataMasjid.jsx'
import KebudayaanPariwisata from '../pages/KebudayaanPariwisata.jsx'
import PengajuanSurat from '../user/PengajuanSurat.jsx'
import UserProfile from '../user/UserProfile.jsx'
import AdminDashboard from '../admin/AdminDashboard.jsx'
import RequireAuth from '../admin/RequireAuth.jsx'
import RequireAdmin from '../admin/RequireAdmin.jsx'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/lembaga" element={<Lembaga />} />
      <Route path="/lembaga/:slug" element={<Lembaga />} />
      <Route path="/potensi" element={<Potensi />} />
      <Route path="/statistik" element={<Statistik />} />
      <Route path="/layanan" element={<Layanan />} />
      <Route
        path="/pengajuan-surat"
        element={
          <RequireAuth>
            <PengajuanSurat />
          </RequireAuth>
        }
      />
      <Route
        path="/user/profile"
        element={
          <RequireAuth>
            <UserProfile />
          </RequireAuth>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/daftar" element={<Daftar />} />
      <Route path="/visi-misi" element={<VisiMisi />} />
      <Route path="/profile-kepala-desa" element={<ProfileKepalaDesa />} />
      <Route path="/informasi" element={<Informasi />} />
      <Route path="/berita/:id" element={<BeritaDetail />} />
      <Route path="/berita" element={<Berita />} />
      <Route path="/galeri" element={<Galeri />} />
      <Route path="/dana-desa" element={<DanaDesa />} />
      <Route path="/kontak" element={<Kontak />} />
      <Route
        path="/struktur-organisasi"
        element={<StrukturOrganisasi />}
      />
      <Route path="/data-kesehatan" element={<DataKesehatan />} />
      <Route path="/data-pendidikan" element={<DataPendidikan />} />
      <Route path="/data-masjid" element={<DataMasjid />} />
      <Route
        path="/kebudayaan-pariwisata"
        element={<KebudayaanPariwisata />}
      />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminDashboard />
          </RequireAdmin>
        }
      />
      
    </Routes>
  )
}

export default AppRoutes


