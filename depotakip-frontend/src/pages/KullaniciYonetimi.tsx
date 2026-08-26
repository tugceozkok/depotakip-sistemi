import { useEffect, useState } from 'react';
import { Plus, AlertCircle, ShieldCheck, User, Pencil } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import KullaniciDrawer from '../components/KullaniciDrawer';
import KullaniciDuzenleDrawer from '../components/KullaniciDuzenleDrawer';
import Pagination, { SAYFA_BOYUTU } from '../components/Pagination';
import type { SystemUser } from '../types';

const ROL_ETIKETLERI: Record<string, string> = {
    ADMIN: 'Admin',
    DEPO: 'Depo Görevlisi',
};

export default function KullaniciYonetimi() {
    const { username: aktifKullanici } = useAuth();

    const [kullanicilar, setKullanicilar] = useState<SystemUser[]>([]);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [duzenlenecekKullanici, setDuzenlenecekKullanici] = useState<SystemUser | null>(null);

    const [sayfa, setSayfa] = useState(1);
    const toplamSayfa = Math.max(1, Math.ceil(kullanicilar.length / SAYFA_BOYUTU));
    const gosterilenSayfa = Math.min(sayfa, toplamSayfa);
    const sayfalanmisKullanicilar = kullanicilar.slice(
        (gosterilenSayfa - 1) * SAYFA_BOYUTU,
        gosterilenSayfa * SAYFA_BOYUTU,
    );

    const fetchKullanicilar = () => {
        setYukleniyor(true);
        setHata(null);
        api.get<SystemUser[]>('/kullanici/liste')
            .then(setKullanicilar)
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Kullanıcı listesi yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca kullanıcı listesini çeker
        fetchKullanicilar();
    }, []);

    return (
        <div className="p-8 h-full flex flex-col relative">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Kullanıcılar</h1>
                </div>
                <button
                    onClick={() => setIsDrawerOpen(true)}
                    className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                >
                    <Plus size={18} />
                    Yeni Kullanıcı
                </button>
            </div>

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center gap-2 text-sm text-red-700 shadow-sm">
                    <AlertCircle size={18} className="text-red-500 shrink-0" />
                    <span>{hata}</span>
                </div>
            )}

            <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
                <div className="flex items-center px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase">
                    <span className="flex-1">Kullanıcı Adı</span>
                    <span className="w-40 shrink-0">Rol</span>
                    <span className="w-28 shrink-0">Durum</span>
                    <span className="w-32 shrink-0 text-right">İşlemler</span>
                </div>

                {yukleniyor && (
                    <div className="px-4 py-8 text-center text-gray-400 text-sm">Yükleniyor...</div>
                )}

                {!yukleniyor && kullanicilar.length === 0 && (
                    <div className="px-4 py-8 text-center text-gray-400 text-sm">Kullanıcı bulunamadı.</div>
                )}

                {!yukleniyor && sayfalanmisKullanicilar.map((k) => (
                    <div key={k.id} className={`flex items-center px-4 py-3 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors ${k.aktif === false ? 'bg-gray-50/60 opacity-80' : ''}`}>
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                            <User size={16} className="text-blue-500 shrink-0" />
                            <span className={`font-semibold truncate ${k.aktif === false ? 'text-gray-500 line-through' : 'text-gray-900'}`}>{k.username}</span>
                            {k.username === aktifKullanici && (
                                <span className="text-xs text-gray-400">(siz)</span>
                            )}
                        </div>
                        <div className="w-40 shrink-0">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                k.role === 'ADMIN' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                                {k.role === 'ADMIN' && <ShieldCheck size={12} />}
                                {ROL_ETIKETLERI[k.role] ?? k.role}
                            </span>
                        </div>
                        <div className="w-28 shrink-0">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                k.aktif !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                            }`}>
                                {k.aktif !== false ? 'Aktif' : 'Pasif'}
                            </span>
                        </div>
                        <div className="w-32 shrink-0 text-right">
                            <button
                                onClick={() => setDuzenlenecekKullanici(k)}
                                className="inline-flex items-center gap-1.5 border border-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-100 transition-colors bg-white text-gray-700"
                            >
                                <Pencil size={14} />
                                Düzenle
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {toplamSayfa > 1 && (
                <div className="flex justify-end mt-4">
                    <Pagination sayfa={gosterilenSayfa} toplamSayfa={toplamSayfa} onSayfaDegistir={setSayfa} />
                </div>
            )}

            <KullaniciDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                onSuccess={fetchKullanicilar}
            />

            <KullaniciDuzenleDrawer
                isOpen={duzenlenecekKullanici !== null}
                onClose={() => setDuzenlenecekKullanici(null)}
                onSuccess={fetchKullanicilar}
                kullanici={duzenlenecekKullanici}
                kendisiMi={duzenlenecekKullanici?.username === aktifKullanici}
            />

        </div>
    );
}
