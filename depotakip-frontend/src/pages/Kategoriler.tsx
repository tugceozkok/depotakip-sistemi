import { useEffect, useMemo, useState } from 'react';
import { Plus, AlertCircle } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import HiyerarsiDrawer from '../components/HiyerarsiDrawer';
import HiyerarsiAgaci from '../components/HiyerarsiAgaci';
import { buildTwoLevelTree } from '../utils/hierarchyTree';
import { KATEGORI_TIPI_ETIKETLERI } from '../utils/kategoriTipEtiketleri';
import type { Category, KategoriTipi, UrunKatalog } from '../types';

export default function Kategoriler() {
    const { isAdmin } = useAuth();
    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    // Bir kategorinin "Davranış Tipi"ni (İzlenebilir Cihaz/Bileşen/Sarf Malzeme) o kategoride
    // zaten ürün varken değiştirmek, mevcut kayıtların barkod/stok mantığını sessizce bozar
    // (örn. barkodlu cihazların bulunduğu bir kategori Sarf Malzeme'ye çevrilirse). Bu yüzden
    // hangi kategorilerin en az bir ürünü olduğunu bilmemiz gerekiyor.
    const [urunSayisiOlanKategoriIdler, setUrunSayisiOlanKategoriIdler] = useState<Set<number>>(new Set());
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [duzenlenecekKategori, setDuzenlenecekKategori] = useState<Category | null>(null);
    const [varsayilanUstId, setVarsayilanUstId] = useState<number | null>(null);
    const [tip, setTip] = useState<KategoriTipi>('IZLENEBILIR_CIHAZ');

    useEffect(() => {
        if (!isDrawerOpen) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca davranış tipini doldurur/sıfırlar
        setTip(duzenlenecekKategori?.tip ?? 'IZLENEBILIR_CIHAZ');
    }, [isDrawerOpen, duzenlenecekKategori]);

    const agac = useMemo(() => buildTwoLevelTree(kategoriler), [kategoriler]);

    const fetchKategoriler = () => {
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<Category[]>('/kategori/liste?sadeceAktifler=false'),
            api.get<UrunKatalog[]>('/katalog/liste'),
        ])
            .then(([kategoriData, katalogData]) => {
                setKategoriler(kategoriData);
                setUrunSayisiOlanKategoriIdler(new Set(katalogData.map((u) => u.kategori.id)));
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Kategoriler yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca kategori listesini çeker
        fetchKategoriler();
    }, []);

    const handleYeniKategori = () => {
        setDuzenlenecekKategori(null);
        setVarsayilanUstId(null);
        setIsDrawerOpen(true);
    };

    const handleAltEkle = (ustKategoriId: number) => {
        setDuzenlenecekKategori(null);
        setVarsayilanUstId(ustKategoriId);
        setIsDrawerOpen(true);
    };

    const handleDuzenle = (kategori: Category) => {
        setDuzenlenecekKategori(kategori);
        setVarsayilanUstId(null);
        setIsDrawerOpen(true);
    };

    const [zorlaSilKategori, setZorlaSilKategori] = useState<Category | null>(null);

    const handleSil = async (kategori: Category, force = false) => {
        setHata(null);
        setZorlaSilKategori(null);
        try {
            await api.delete(`/kategori/${kategori.id}`, force);
            fetchKategoriler();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Kategori silinemedi.');
            if (!force && isAdmin) setZorlaSilKategori(kategori);
        }
    };

    return (
        <div className="p-8 h-full flex flex-col relative">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Kategoriler</h1>
                </div>
                <button
                    onClick={handleYeniKategori}
                    className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                >
                    <Plus size={18} />
                    Yeni Kategori
                </button>
            </div>

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center justify-between gap-3 text-sm text-red-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} className="text-red-500 shrink-0" />
                        <span>{hata}</span>
                    </div>
                    {zorlaSilKategori && (
                        <button
                            onClick={() => handleSil(zorlaSilKategori, true)}
                            className="shrink-0 text-xs font-semibold text-red-700 border border-red-300 rounded px-2 py-1 hover:bg-red-100"
                        >
                            Yine de sil
                        </button>
                    )}
                </div>
            )}

            {yukleniyor ? (
                <div className="bg-white border border-gray-200 rounded-md px-4 py-8 text-center text-gray-400 text-sm">Yükleniyor...</div>
            ) : (
                <HiyerarsiAgaci
                    koklar={agac}
                    bosMesaj="Kategori bulunamadı."
                    onDuzenle={handleDuzenle}
                    onAltEkle={handleAltEkle}
                    onSil={handleSil}
                    silUyariMesaji={(k) => (urunSayisiOlanKategoriIdler.has(k.id) ? 'Bu kategoriye bağlı ürünler bulunmaktadır. Silinsin mi?' : null)}
                />
            )}

            <HiyerarsiDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                onSuccess={fetchKategoriler}
                baslikTekil="Kategori"
                adOrnek="Örn: Geliştirme Kartları"
                anaKalmaZorunluMesaji="Bu kategorinin alt kategorileri olduğu için Ana kategori olarak kalmak zorunda."
                ekleEndpoint="/kategori/ekle"
                guncelleEndpointOnEki="/kategori"
                tumOgeler={kategoriler}
                duzenlenecek={duzenlenecekKategori}
                varsayilanUstId={varsayilanUstId}
                ekstraRequestVerisi={{ tip }}
                ekstraFormAlani={
                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Davranış Tipi</label>
                        <select
                            value={tip}
                            onChange={(e) => setTip(e.target.value as KategoriTipi)}
                            disabled={!!duzenlenecekKategori && urunSayisiOlanKategoriIdler.has(duzenlenecekKategori.id)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-gray-100 disabled:text-gray-500"
                        >
                            {(Object.keys(KATEGORI_TIPI_ETIKETLERI) as KategoriTipi[]).map((t) => (
                                <option key={t} value={t}>{KATEGORI_TIPI_ETIKETLERI[t]}</option>
                            ))}
                        </select>
                        {duzenlenecekKategori && urunSayisiOlanKategoriIdler.has(duzenlenecekKategori.id) && (
                            <p className="text-xs text-gray-400 mt-1">
                                Bu kategoride zaten ürün kayıtlı olduğu için davranış tipi değiştirilemez —
                                değiştirmek mevcut kayıtların barkod/stok mantığını bozar.
                            </p>
                        )}
                    </div>
                }
            />

        </div>
    );
}
