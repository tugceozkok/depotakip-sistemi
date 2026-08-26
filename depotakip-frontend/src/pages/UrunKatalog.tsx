import { useEffect, useMemo, useState } from 'react';
import { Plus, AlertCircle, Package, Pencil, Trash2, Check, X as XIcon } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import UrunKatalogDrawer from '../components/UrunKatalogDrawer';
import Pagination, { SAYFA_BOYUTU } from '../components/Pagination';
import type { UrunKatalog as UrunKatalogTipi } from '../types';

const buttonClass =
    'flex items-center gap-1.5 border border-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-100 transition-colors bg-white text-gray-700';

export default function UrunKatalogSayfasi() {
    const { isAdmin } = useAuth();
    const [urunler, setUrunler] = useState<UrunKatalogTipi[]>([]);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [duzenlenecekUrun, setDuzenlenecekUrun] = useState<UrunKatalogTipi | null>(null);
    const [silOnayId, setSilOnayId] = useState<number | null>(null);
    // Normal silme, kayıtlı cihazı/geçmişi olan ürünlerde backend tarafından reddedilir —
    // Admin ise reddedilen ürünü burada tutup hata mesajının yanında "yine de sil" seçeneği sunuyoruz.
    const [zorlaSilUrun, setZorlaSilUrun] = useState<UrunKatalogTipi | null>(null);

    // Sarf malzemeler kendi barkodsuz stok/kullanım akışıyla "Sarf Malzemeler" sayfasında
    // yönetiliyor — burası sadece envanterdeki barkodlu cihazların bağlandığı marka/model
    // tanımlarını listelemeli, aksi halde aynı ürün iki farklı sayfada karışık görünür.
    const cihazModelleri = useMemo(() => urunler.filter((u) => u.kategori?.tip !== 'SARF_MALZEME'), [urunler]);

    const [sayfa, setSayfa] = useState(1);
    const toplamSayfa = Math.max(1, Math.ceil(cihazModelleri.length / SAYFA_BOYUTU));
    const gosterilenSayfa = Math.min(sayfa, toplamSayfa);
    const sayfalanmisModeller = cihazModelleri.slice(
        (gosterilenSayfa - 1) * SAYFA_BOYUTU,
        gosterilenSayfa * SAYFA_BOYUTU,
    );

    const fetchUrunler = () => {
        setYukleniyor(true);
        setHata(null);
        api.get<UrunKatalogTipi[]>('/katalog/liste')
            .then(setUrunler)
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Ürün kataloğu yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca ürün listesini çeker
        fetchUrunler();
    }, []);

    const handleYeniUrun = () => {
        setDuzenlenecekUrun(null);
        setIsDrawerOpen(true);
    };

    const handleDuzenle = (urun: UrunKatalogTipi) => {
        setDuzenlenecekUrun(urun);
        setIsDrawerOpen(true);
    };

    const handleSil = async (urun: UrunKatalogTipi, force = false) => {
        setHata(null);
        setZorlaSilUrun(null);
        try {
            await api.delete(`/katalog/${urun.id}`, force);
            setSilOnayId(null);
            fetchUrunler();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Ürün silinemedi.');
            setSilOnayId(null);
            if (!force && isAdmin) setZorlaSilUrun(urun);
        }
    };

    return (
        <div className="p-8 h-full flex flex-col relative">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Ürün Kataloğu</h1>
                </div>
                <button
                    onClick={handleYeniUrun}
                    className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                >
                    <Plus size={18} />
                    Yeni Ürün
                </button>
            </div>

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center justify-between gap-3 text-sm text-red-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} className="text-red-500 shrink-0" />
                        <span>{hata}</span>
                    </div>
                    {zorlaSilUrun && (
                        <button
                            onClick={() => handleSil(zorlaSilUrun, true)}
                            className="shrink-0 text-xs font-semibold text-red-700 border border-red-300 rounded px-2 py-1 hover:bg-red-100"
                        >
                            Yine de sil
                        </button>
                    )}
                </div>
            )}

            <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
                <div className="flex items-center px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase">
                    <span className="flex-1">Ürün Adı</span>
                    <span className="w-40 shrink-0">Marka</span>
                    <span className="w-40 shrink-0">Model</span>
                    <span className="w-48 shrink-0">Kategori</span>
                    <span className="w-56 shrink-0 text-right">İşlemler</span>
                </div>

                {yukleniyor && (
                    <div className="px-4 py-8 text-center text-gray-400 text-sm">Yükleniyor...</div>
                )}

                {!yukleniyor && cihazModelleri.length === 0 && (
                    <div className="px-4 py-8 text-center text-gray-400 text-sm">Henüz ürün eklenmemiş.</div>
                )}

                {!yukleniyor && sayfalanmisModeller.map((u) => (
                    <div key={u.id} className="flex items-center px-4 py-3 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors">
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                            <Package size={16} className="text-blue-500 shrink-0" />
                            <span className="font-semibold text-gray-900 truncate">{u.ad}</span>
                        </div>
                        <span className="w-40 shrink-0 text-gray-600 truncate">{u.marka ?? '-'}</span>
                        <span className="w-40 shrink-0 text-gray-600 truncate">{u.model ?? '-'}</span>
                        <span className="w-48 shrink-0 text-gray-600 truncate">{u.kategori?.name ?? '-'}</span>
                        <div className="w-56 shrink-0 flex items-center justify-end gap-2">
                            {silOnayId === u.id ? (
                                <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded px-2 py-1">
                                    <span className="text-xs text-red-700 font-medium">Silinsin mi?</span>
                                    <button onClick={() => handleSil(u)} className="p-1 text-red-600 hover:bg-red-100 rounded" title="Evet, sil">
                                        <Check size={14} />
                                    </button>
                                    <button onClick={() => setSilOnayId(null)} className="p-1 text-gray-500 hover:bg-gray-200 rounded" title="Vazgeç">
                                        <XIcon size={14} />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <button onClick={() => handleDuzenle(u)} className={buttonClass}>
                                        <Pencil size={14} />
                                        Düzenle
                                    </button>
                                    <button onClick={() => setSilOnayId(u.id)} className={buttonClass}>
                                        <Trash2 size={14} />
                                        Sil
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {toplamSayfa > 1 && (
                <div className="flex justify-end mt-4">
                    <Pagination sayfa={gosterilenSayfa} toplamSayfa={toplamSayfa} onSayfaDegistir={setSayfa} />
                </div>
            )}

            <UrunKatalogDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                onSuccess={fetchUrunler}
                duzenlenecek={duzenlenecekUrun}
                kategoriTipHaric="SARF_MALZEME"
            />

        </div>
    );
}
