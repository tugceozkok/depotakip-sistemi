import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import RequireAuth from './components/RequireAuth';
import Dashboard from './pages/Dashboard';
import Raporlar from './pages/Raporlar';
import Envanter from './pages/Envanter';
import CihazDetay from './pages/CihazDetay';
import Hareketler from './pages/Hareketler'; // Log sayfasını içe aktardık
import Islemler from './pages/Islemler';
import ServisKaydi from './pages/ServisKaydi';
import CihazEkle from './pages/CihazEkle';
import SarfMalzemeler from './pages/SarfMalzemeler';
import Kategoriler from './pages/Kategoriler';
import Lokasyonlar from './pages/Lokasyonlar';
import UrunKatalog from './pages/UrunKatalog';
import PersonelYonetimi from './pages/Personel';
import KullaniciYonetimi from './pages/KullaniciYonetimi';
import Login from './pages/Login';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RefreshProvider } from './context/RefreshContext';

function RequireAdmin({ children }: { children: React.ReactNode }) {
    const { isAdmin } = useAuth();
    if (!isAdmin) {
        return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<Login />} />

                    <Route
                        path="*"
                        element={
                            <RequireAuth>
                                <RefreshProvider>
                                    <div className="flex h-screen bg-brand-light font-sans overflow-hidden text-gray-800">

                                        <Sidebar />

                                        <main className="flex-1 flex flex-col h-full overflow-hidden">
                                            {/* URL'e göre değişen sayfa içerikleri buraya gelecek */}
                                            <div className="flex-1 overflow-auto">
                                                <Routes>
                                                    <Route path="/" element={<Navigate to="/envanter" replace />} />
                                                    <Route path="/dashboard" element={<Dashboard />} />
                                                    <Route path="/raporlar" element={<Raporlar />} />
                                                    <Route path="/envanter" element={<Envanter />} />
                                                    <Route path="/envanter/:barkod" element={<CihazDetay />} />
                                                    <Route path="/envanter/:barkod/duzenle" element={<CihazEkle />} />

                                                    {/* Yeni eklediğimiz Hareket Geçmişi (Loglar) rotası */}
                                                    <Route path="/hareketler" element={<Hareketler />} />
                                                    <Route path="/islemler" element={<Islemler />} />
                                                    <Route path="/islemler/servis-kaydi" element={<ServisKaydi />} />
                                                    <Route path="/islemler/cihaz-ekle" element={<CihazEkle />} />
                                                    <Route path="/islem-ekle" element={<Navigate to="/islemler" replace />} />
                                                    <Route path="/sarf-malzemeler" element={<SarfMalzemeler />} />

                                                    <Route path="/kategoriler" element={<RequireAdmin><Kategoriler /></RequireAdmin>} />
                                                    <Route path="/lokasyonlar" element={<RequireAdmin><Lokasyonlar /></RequireAdmin>} />
                                                    <Route path="/katalog" element={<RequireAdmin><UrunKatalog /></RequireAdmin>} />
                                                    <Route path="/personel" element={<RequireAdmin><PersonelYonetimi /></RequireAdmin>} />
                                                    <Route path="/kullanicilar" element={<RequireAdmin><KullaniciYonetimi /></RequireAdmin>} />

                                                    <Route path="*" element={<div className="p-8 font-medium text-gray-500">Bu sayfa henüz yapılmadı.</div>} />
                                                </Routes>
                                            </div>
                                        </main>

                                    </div>
                                </RefreshProvider>
                            </RequireAuth>
                        }
                    />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;