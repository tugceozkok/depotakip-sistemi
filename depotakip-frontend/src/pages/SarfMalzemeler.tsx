import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Search, ChevronRight, PackageOpen, PackagePlus, PackageMinus, Send, ClipboardList, AlertCircle, Pencil, Trash2, Check, X as XIcon,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import LokasyonIkiAsamaliSecici from '../components/LokasyonIkiAsamaliSecici';
import UrunKatalogDrawer from '../components/UrunKatalogDrawer';
import Pagination, { SAYFA_BOYUTU } from '../components/Pagination';
import SarfMalzemeDetayDrawer from '../components/SarfMalzemeDetayDrawer';
import SarfMalzemeKullanDrawer from '../components/SarfMalzemeKullanDrawer';
import StokGirisiDrawer from '../components/StokGirisiDrawer';
import SarfMalzemeGonderDrawer from '../components/SarfMalzemeGonderDrawer';
import type { Category, EnvanterHareketi, UrunKatalog } from '../types';

// Ürün bazlı bir "minimum stok" alanı backend'de yok (bu, katalogda her ürüne özel
// bir eşik tanımlamayı gerektirir) — bu yüzden burada sabit, kaba bir eşik kullanılıyor.
// Amaç sıfıra düşene kadar hiç uyarı olmaması yerine en azından kaba bir öncelik sinyali
// vermek; ürüne özel gerçek bir eşik için backend'e alan eklenmesi gerekir.
const KRITIK_STOK_ESIGI = 5;
const AZ_STOK_ESIGI = 15;

export default function SarfMalzemeler() {
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const [urunler, setUrunler] = useState<UrunKatalog[]>([]);
    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    const [hareketler, setHareketler] = useState<EnvanterHareketi[]>([]);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [metinFiltre, setMetinFiltre] = useState('');
    const [kategoriFiltre, setKategoriFiltre] = useState('');
    const [seciliUrun, setSeciliUrun] = useState<UrunKatalog | null>(null);
    const [isDetayDrawerOpen, setIsDetayDrawerOpen] = useState(false);
    const [kullanilacakUrun, setKullanilacakUrun] = useState<UrunKatalog | null>(null);
    const [isKullanDrawerOpen, setIsKullanDrawerOpen] = useState(false);
    const [stokGirisiYapilacakUrun, setStokGirisiYapilacakUrun] = useState<UrunKatalog | null>(null);
    const [isStokGirisiDrawerOpen, setIsStokGirisiDrawerOpen] = useState(false);
    const [gonderilecekUrun, setGonderilecekUrun] = useState<UrunKatalog | null>(null);
    const [isGonderDrawerOpen, setIsGonderDrawerOpen] = useState(false);
    const [duzenlenecekUrun, setDuzenlenecekUrun] = useState<UrunKatalog | null>(null);
    const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
    const [silOnayId, setSilOnayId] = useState<number | null>(null);
    // Normal silme, stok geçmişi olan üründe backend tarafından reddedilir — Admin ise
    // reddedilen ürünü burada tutup hata mesajının yanında "yine de sil" seçeneği sunuyoruz.
    const [zorlaSilUrun, setZorlaSilUrun] = useState<UrunKatalog | null>(null);

    const [sonBasarili, setSonBasarili] = useState<string | null>(null);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- URL query parametreleri dıştan gelen bir giriş
        setMetinFiltre(searchParams.get('q') ?? '');
        setKategoriFiltre(searchParams.get('kategori') ?? '');
    }, [searchParams]);

    const guncelleFiltre = (anahtar: string, deger: string) => {
        setSearchParams((onceki) => {
            const yeni = new URLSearchParams(onceki);
            if (deger) yeni.set(anahtar, deger);
            else yeni.delete(anahtar);
            return yeni;
        });
    };

    const verileriYukle = () => {
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<UrunKatalog[]>('/katalog/liste'),
            api.get<Category[]>('/kategori/liste'),
            api.get<EnvanterHareketi[]>('/hareket/liste'),
        ])
            .then(([katalogData, kategoriData, hareketData]) => {
                setUrunler(katalogData.filter((u) => u.kategori.tip === 'SARF_MALZEME'));
                setKategoriler(kategoriData);
                setHareketler(hareketData);
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Sarf malzeme verileri yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca verileri çeker
        verileriYukle();
    }, []);

    const sarfKategorileri = useMemo(
        () => kategoriler.filter((k) => k.tip === 'SARF_MALZEME'),
        [kategoriler],
    );

    const secilenKategoriPath = useMemo(() => {
        if (!kategoriFiltre) return null;
        return kategoriler.find((k) => String(k.id) === kategoriFiltre)?.path ?? null;
    }, [kategoriFiltre, kategoriler]);

    const filtrelenenUrunler = useMemo(() => {
        const terim = metinFiltre.trim().toLowerCase();
        return urunler.filter((urun) => {
            if (secilenKategoriPath) {
                const p = urun.kategori?.path;
                if (!p || (p !== secilenKategoriPath && !p.startsWith(`${secilenKategoriPath}.`))) return false;
            }
            if (terim) {
                const alanlar = [urun.ad, urun.marka, urun.model, urun.kategori?.name];
                if (!alanlar.some((alan) => alan?.toLowerCase().includes(terim))) return false;
            }
            return true;
        }).sort((a, b) => a.kategori.name.localeCompare(b.kategori.name, 'tr') || a.ad.localeCompare(b.ad, 'tr'));
    }, [urunler, secilenKategoriPath, metinFiltre]);

    const toplamStok = useMemo(
        () => filtrelenenUrunler.reduce((toplam, u) => toplam + (u.stokAdedi ?? 0), 0),
        [filtrelenenUrunler],
    );

    const kritikStoktakiUrunSayisi = useMemo(
        () => filtrelenenUrunler.filter((u) => (u.stokAdedi ?? 0) <= KRITIK_STOK_ESIGI).length,
        [filtrelenenUrunler],
    );

    const [sayfa, setSayfa] = useState(1);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- filtre değişince ilk sayfaya döner
        setSayfa(1);
    }, [secilenKategoriPath, metinFiltre]);
    const toplamSayfa = Math.max(1, Math.ceil(filtrelenenUrunler.length / SAYFA_BOYUTU));
    const gosterilenSayfa = Math.min(sayfa, toplamSayfa);
    const sayfalanmisUrunler = filtrelenenUrunler.slice(
        (gosterilenSayfa - 1) * SAYFA_BOYUTU,
        gosterilenSayfa * SAYFA_BOYUTU,
    );

    const hareketlerByUrunId = useMemo(() => {
        const harita = new Map<number, EnvanterHareketi[]>();
        hareketler.forEach((h) => {
            if (!h.urunKatalog) return;
            const liste = harita.get(h.urunKatalog.id) ?? [];
            liste.push(h);
            harita.set(h.urunKatalog.id, liste);
        });
        return harita;
    }, [hareketler]);

    const satiraTikla = (urun: UrunKatalog) => {
        setSeciliUrun(urun);
        setIsDetayDrawerOpen(true);
    };

    const kullanTikla = (e: React.MouseEvent, urun: UrunKatalog) => {
        e.stopPropagation();
        setKullanilacakUrun(urun);
        setIsKullanDrawerOpen(true);
    };

    const handleKullanBasarili = () => {
        setSonBasarili('Kullanım kaydedildi, stoktan düşüldü.');
        verileriYukle();
    };

    const stokGirisiTikla = (e: React.MouseEvent, urun: UrunKatalog) => {
        e.stopPropagation();
        setStokGirisiYapilacakUrun(urun);
        setIsStokGirisiDrawerOpen(true);
    };

    const handleStokGirisiBasarili = () => {
        setSonBasarili('Stok girişi kaydedildi.');
        verileriYukle();
    };

    const gonderTikla = (e: React.MouseEvent, urun: UrunKatalog) => {
        e.stopPropagation();
        setGonderilecekUrun(urun);
        setIsGonderDrawerOpen(true);
    };

    const handleGonderBasarili = () => {
        setSonBasarili('Gönderim kaydedildi, stoktan düşüldü.');
        verileriYukle();
    };

    const duzenleTikla = (e: React.MouseEvent, urun: UrunKatalog) => {
        e.stopPropagation();
        setDuzenlenecekUrun(urun);
        setIsEditDrawerOpen(true);
    };

    const handleDuzenlemeBasarili = () => {
        setSonBasarili('Ürün güncellendi.');
        verileriYukle();
    };

    const silTikla = (e: React.MouseEvent, id: number) => {
        e.stopPropagation();
        setSilOnayId(id);
    };

    const handleSil = async (e: React.MouseEvent, urun: UrunKatalog, force = false) => {
        e.stopPropagation();
        setHata(null);
        setSilOnayId(null);
        setZorlaSilUrun(null);
        try {
            await api.delete(`/katalog/${urun.id}`, force);
            verileriYukle();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Ürün silinemedi.');
            if (!force && isAdmin) setZorlaSilUrun(urun);
        }
    };

    const seciliUrunHareketleri = useMemo(() => {
        if (!seciliUrun) return [];
        return (hareketlerByUrunId.get(seciliUrun.id) ?? [])
            .slice()
            .sort((a, b) => b.islemTarihi.localeCompare(a.islemTarihi));
    }, [seciliUrun, hareketlerByUrunId]);

    return (
        <div className="p-8 h-full flex flex-col overflow-y-auto">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Sarf Malzemeler</h1>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => navigate('/islemler/cihaz-ekle')}
                        className="flex items-center gap-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
                    >
                        <PackageOpen size={18} />
                        Ürün Ekle
                    </button>
                    <button
                        onClick={() => navigate('/islemler/servis-kaydi')}
                        className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
                    >
                        <ClipboardList size={18} />
                        Servis Kaydı Oluştur
                    </button>
                </div>
            </div>

            {sonBasarili && (
                <div className="mb-4 bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm rounded-lg p-3">
                    {sonBasarili}
                </div>
            )}

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center justify-between gap-3 text-sm text-red-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} className="text-red-500 shrink-0" />
                        <span>{hata}</span>
                    </div>
                    {zorlaSilUrun && (
                        <button
                            onClick={(e) => handleSil(e, zorlaSilUrun, true)}
                            className="shrink-0 text-xs font-semibold text-red-700 border border-red-300 rounded px-2 py-1 hover:bg-red-100"
                        >
                            Yine de sil
                        </button>
                    )}
                </div>
            )}

            <div className="flex flex-wrap gap-6 mb-4">
                <div className="flex flex-col">
                    <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Ara</label>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                        <input
                            type="text"
                            value={metinFiltre}
                            onChange={(e) => { setMetinFiltre(e.target.value); guncelleFiltre('q', e.target.value); }}
                            placeholder="Ürün adı, marka, model, kategori..."
                            className="border border-gray-200 rounded-md pl-7 pr-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                        />
                    </div>
                </div>

                <div className="flex flex-col">
                    <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Kategori</label>
                    <LokasyonIkiAsamaliSecici
                        lokasyonlar={sarfKategorileri}
                        value={kategoriFiltre}
                        onChange={(deger) => { setKategoriFiltre(deger); guncelleFiltre('kategori', deger); }}
                        fakulteBosEtiket="Tüm kategoriler"
                        bolumBosEtiket="Tüm alt kategoriler"
                        zorunluBolum={false}
                        selectClassName="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
                    />
                </div>
            </div>

            <div className="bg-white flex-1 rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50/50 text-gray-500 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 w-8"></th>
                                <th className="px-6 py-4">Ürün</th>
                                <th className="px-6 py-4">Kategori</th>
                                <th className="px-6 py-4 text-right">Stok Adedi</th>
                                <th className="px-6 py-4 text-right">İşlemler</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {yukleniyor && (
                                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Yükleniyor...</td></tr>
                            )}
                            {!yukleniyor && filtrelenenUrunler.length === 0 && (
                                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Kayıt bulunamadı.</td></tr>
                            )}
                            {!yukleniyor && sayfalanmisUrunler.map((urun) => {
                                const gecmisVarMi = (hareketlerByUrunId.get(urun.id)?.length ?? 0) > 0;
                                return (
                                <tr
                                    key={urun.id}
                                    onClick={() => satiraTikla(urun)}
                                    className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                                >
                                    <td className="px-6 py-4 text-gray-400">
                                        <ChevronRight size={16} />
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-gray-800">{urun.ad}</div>
                                        {(urun.marka || urun.model) && (
                                            <div className="text-xs text-gray-400 mt-0.5">{[urun.marka, urun.model].filter(Boolean).join(' ')}</div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">{urun.kategori.name}</td>
                                    <td className="px-6 py-4 text-right">
                                        {(() => {
                                            const stok = urun.stokAdedi ?? 0;
                                            const renk = stok <= KRITIK_STOK_ESIGI
                                                ? 'bg-red-100 text-red-700'
                                                : stok <= AZ_STOK_ESIGI
                                                    ? 'bg-amber-100 text-amber-700'
                                                    : 'bg-purple-100 text-purple-700';
                                            return (
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${renk}`} title={stok <= KRITIK_STOK_ESIGI ? 'Kritik stok seviyesi' : stok <= AZ_STOK_ESIGI ? 'Stok azalıyor' : undefined}>
                                                    {stok} adet
                                                </span>
                                            );
                                        })()}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {silOnayId === urun.id ? (
                                            <div className="flex justify-end items-center gap-2 bg-red-50 border border-red-100 rounded px-2 py-1 max-w-[260px]">
                                                <span className="text-xs text-red-700 font-medium">
                                                    {gecmisVarMi
                                                        ? 'Bu ürüne ait stok hareket geçmişi bulunmaktadır. Silinsin mi?'
                                                        : 'Silinsin mi?'}
                                                </span>
                                                <button onClick={(e) => handleSil(e, urun)} className="p-1 text-red-600 hover:bg-red-100 rounded shrink-0" title="Evet, sil">
                                                    <Check size={14} />
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); setSilOnayId(null); }} className="p-1 text-gray-500 hover:bg-gray-200 rounded shrink-0" title="Vazgeç">
                                                    <XIcon size={14} />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex justify-end items-center gap-2">
                                                <button
                                                    onClick={(e) => stokGirisiTikla(e, urun)}
                                                    className="p-1.5 text-teal-600 hover:text-teal-700 hover:bg-teal-50 rounded transition-colors"
                                                    title="Stok Girişi Yap (depoya ekle)"
                                                >
                                                    <PackagePlus size={16} />
                                                </button>
                                                <button
                                                    onClick={(e) => kullanTikla(e, urun)}
                                                    disabled={(urun.stokAdedi ?? 0) === 0}
                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 rounded-lg border border-amber-100 transition-colors"
                                                    title="Kullanılan adedi girip stoktan düşün"
                                                >
                                                    <PackageMinus size={14} />
                                                    Kullan
                                                </button>
                                                <button
                                                    onClick={(e) => gonderTikla(e, urun)}
                                                    disabled={(urun.stokAdedi ?? 0) === 0}
                                                    className="p-1.5 text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50 disabled:opacity-40 disabled:cursor-not-allowed rounded transition-colors"
                                                    title="Bir lokasyona gönder (stoktan düşer)"
                                                >
                                                    <Send size={16} />
                                                </button>
                                                <button
                                                    onClick={(e) => duzenleTikla(e, urun)}
                                                    className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                                                    title="Düzenle"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    onClick={(e) => silTikla(e, urun.id)}
                                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                    title={gecmisVarMi ? 'Sil (stok geçmişi var, sistem engelleyebilir)' : 'Sil'}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="border-t border-gray-200 p-4 flex items-center justify-between text-sm text-gray-500 bg-gray-50/30 mt-auto">
                    <span className="flex items-center gap-3">
                        {filtrelenenUrunler.length} ürün çeşidi listeleniyor
                        {kritikStoktakiUrunSayisi > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700" title={`${KRITIK_STOK_ESIGI} adet ve altı`}>
                                <AlertCircle size={12} />
                                {kritikStoktakiUrunSayisi} ürün kritik stokta
                            </span>
                        )}
                    </span>
                    <Pagination sayfa={gosterilenSayfa} toplamSayfa={toplamSayfa} onSayfaDegistir={setSayfa} />
                    <span className="font-medium text-gray-700">Toplam stok: {toplamStok} adet</span>
                </div>
            </div>

            <SarfMalzemeDetayDrawer
                isOpen={isDetayDrawerOpen}
                onClose={() => setIsDetayDrawerOpen(false)}
                urun={seciliUrun}
                hareketler={seciliUrunHareketleri}
            />

            <SarfMalzemeKullanDrawer
                isOpen={isKullanDrawerOpen}
                onClose={() => setIsKullanDrawerOpen(false)}
                urun={kullanilacakUrun}
                onSuccess={handleKullanBasarili}
            />

            <StokGirisiDrawer
                isOpen={isStokGirisiDrawerOpen}
                onClose={() => setIsStokGirisiDrawerOpen(false)}
                urun={stokGirisiYapilacakUrun}
                onSuccess={handleStokGirisiBasarili}
            />

            <SarfMalzemeGonderDrawer
                isOpen={isGonderDrawerOpen}
                onClose={() => setIsGonderDrawerOpen(false)}
                urun={gonderilecekUrun}
                onSuccess={handleGonderBasarili}
            />

            <UrunKatalogDrawer
                isOpen={isEditDrawerOpen}
                onClose={() => setIsEditDrawerOpen(false)}
                onSuccess={handleDuzenlemeBasarili}
                duzenlenecek={duzenlenecekUrun}
            />

        </div>
    );
}
