import { useEffect, useState, useMemo, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
    BarChart3, Calendar, RefreshCw, AlertCircle, Wrench, Building2,
    Layers, Filter, FileSpreadsheet, FileText, CheckSquare, Square,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X, ExternalLink,
    Search, User, Tag, Check
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useListeDegerleri } from '../hooks/useListeDegerleri';
import type {
    Category, Location, Personel,
    ServisDetayRaporItemResponse, ServisDetayRaporPageResponse,
    ServisRaporExportAlan, ServisRaporExportRequest
} from '../types';

interface KolonSecenek {
    alan: ServisRaporExportAlan;
    baslik: string;
    varsayilan: boolean;
}

const TUM_KOLONLAR: KolonSecenek[] = [
    { alan: 'TARIH', baslik: 'İşlem Tarihi', varsayilan: true },
    { alan: 'BARKOD', baslik: 'Barkod', varsayilan: true },
    { alan: 'URUN_ADI', baslik: 'Demirbaş', varsayilan: true },
    { alan: 'KATEGORI', baslik: 'Kategori', varsayilan: true },
    { alan: 'FAKULTE', baslik: 'Fakülte', varsayilan: true },
    { alan: 'ALT_BIRIM', baslik: 'Alt Birim', varsayilan: true },
    { alan: 'YAPILAN_ISLEMLER', baslik: 'Yapılan İşlemler', varsayilan: true },
    { alan: 'KONDISYON', baslik: 'Nitelik', varsayilan: true },
    { alan: 'PERSONEL', baslik: 'Zimmetli Personel', varsayilan: true },
    { alan: 'ISLEM_YAPAN', baslik: 'İşlemi Yapan', varsayilan: true },
    { alan: 'TEKNISYEN', baslik: 'Teknisyen', varsayilan: false },
    { alan: 'GELDIGI_YER', baslik: 'Geldiği Yer', varsayilan: false },
    { alan: 'EBYS_EVRAK_NO', baslik: 'EBYS Evrak No', varsayilan: false },
    { alan: 'EBYS_CEVAP_NO', baslik: 'EBYS Cevap No', varsayilan: false },
    { alan: 'GENEL_NOT', baslik: 'Genel Not', varsayilan: false },
];

export default function Raporlar() {
    const [searchParams, setSearchParams] = useSearchParams();

    // Filtre State'leri
    const [baslangicTarihi, setBaslangicTarihi] = useState<string>(searchParams.get('baslangicTarihi') || '');
    const [bitisTarihi, setBitisTarihi] = useState<string>(searchParams.get('bitisTarihi') || '');
    const [anaBirimLokasyonId, setAnaBirimLokasyonId] = useState<string>(searchParams.get('anaBirimLokasyonId') || searchParams.get('fakulteId') || '');
    const [lokasyonId, setLokasyonId] = useState<string>(searchParams.get('lokasyonId') || '');
    const [kategoriId, setKategoriId] = useState<string>(searchParams.get('kategoriId') || '');
    const [yapilanIslemId, setYapilanIslemId] = useState<string>(searchParams.get('yapilanIslemId') || searchParams.get('islemId') || '');
    const [kondisyonId, setKondisyonId] = useState<string>(searchParams.get('kondisyonId') || '');
    const [personelId, setPersonelId] = useState<string>(searchParams.get('personelId') || '');
    const [barkod, setBarkod] = useState<string>(searchParams.get('barkod') || '');
    const [urunAdi, setUrunAdi] = useState<string>(searchParams.get('urunAdi') || '');

    const [sayfa, setSayfa] = useState<number>(0);
    const [sayfaBoyutu, setSayfaBoyutu] = useState<number>(20);

    // Dışa Aktarma Seçili Kolonlar
    const [seciliKolonlar, setSeciliKolonlar] = useState<ServisRaporExportAlan[]>(
        TUM_KOLONLAR.filter((k) => k.varsayilan).map((k) => k.alan)
    );

    // Veri ve Referans State'leri
    const [raporSonuc, setRaporSonuc] = useState<ServisDetayRaporPageResponse | null>(null);
    const [lokasyonlar, setLokasyonlar] = useState<Location[]>([]);
    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    const [personeller, setPersoneller] = useState<Personel[]>([]);
    const { degerler: yapilanIslemDegerleri } = useListeDegerleri('YAPILAN_ISLEMLER', false);
    const { degerler: kondisyonDegerleri } = useListeDegerleri('DURUM', false);

    const [yukleniyor, setYukleniyor] = useState(true);
    const [exportYukleniyor, setExportYukleniyor] = useState<'EXCEL' | 'PDF' | null>(null);
    const [hata, setHata] = useState<string | null>(null);

    // Detay Modal State'i
    const [seciliDetay, setSeciliDetay] = useState<ServisDetayRaporItemResponse | null>(null);

    // Ana Birimler (Kök Lokasyonlar: path içinde nokta bulunmayanlar)
    const anaBirimLokasyonlar = useMemo(() => {
        return lokasyonlar.filter((l) => !l.path.includes('.'));
    }, [lokasyonlar]);

    // Seçili Ana Birimin Alt Lokasyonları
    const altLokasyonlar = useMemo(() => {
        if (!anaBirimLokasyonId) return lokasyonlar;
        const anaLok = lokasyonlar.find((l) => String(l.id) === anaBirimLokasyonId);
        if (!anaLok) return lokasyonlar;
        return lokasyonlar.filter((l) => l.path.startsWith(`${anaLok.path}.`));
    }, [lokasyonlar, anaBirimLokasyonId]);

    // Referans Verileri Getir (Lokasyon, Kategori, Personel)
    useEffect(() => {
        Promise.all([
            api.get<Location[]>('/lokasyon/liste?sadeceAktifler=false'),
            api.get<Category[]>('/kategori/liste?sadeceAktifler=false'),
            api.get<Personel[]>('/personel/liste?sadeceAktifler=false'),
        ])
            .then(([lokData, katData, perData]) => {
                setLokasyonlar(lokData);
                setKategoriler(katData);
                setPersoneller(perData);
            })
            .catch((err) => {
                console.error('Referans verileri alınamadı:', err);
            });
    }, []);

    // Rapor Verilerini Getir
    const raporVerileriniGetir = useCallback(() => {
        setYukleniyor(true);
        setHata(null);

        const params = new URLSearchParams();
        params.set('page', String(sayfa));
        params.set('size', String(sayfaBoyutu));

        if (baslangicTarihi) params.set('baslangicTarihi', baslangicTarihi);
        if (bitisTarihi) params.set('bitisTarihi', bitisTarihi);
        if (anaBirimLokasyonId) params.set('anaBirimLokasyonId', anaBirimLokasyonId);
        if (lokasyonId) params.set('lokasyonId', lokasyonId);
        if (kategoriId) params.set('kategoriId', kategoriId);
        if (yapilanIslemId) params.set('yapilanIslemId', yapilanIslemId);
        if (kondisyonId) params.set('kondisyonId', kondisyonId);
        if (personelId) params.set('personelId', personelId);
        if (barkod.trim()) params.set('barkod', barkod.trim());
        if (urunAdi.trim()) params.set('urunAdi', urunAdi.trim());

        api.get<ServisDetayRaporPageResponse>(`/rapor/servis-detay?${params.toString()}`)
            .then((res) => {
                setRaporSonuc(res);
            })
            .catch((err) => {
                setHata(err instanceof ApiError ? err.message : 'Rapor verileri alınamadı.');
            })
            .finally(() => {
                setYukleniyor(false);
            });
    }, [
        sayfa, sayfaBoyutu, baslangicTarihi, bitisTarihi, anaBirimLokasyonId,
        lokasyonId, kategoriId, yapilanIslemId, kondisyonId, personelId, barkod, urunAdi
    ]);

    // Sayfa veya sayfa boyutu değiştiğinde otomatik çek
    useEffect(() => {
        raporVerileriniGetir();
    }, [raporVerileriniGetir]);

    // Hızlı Tarih Seçimleri
    const hizliTarihUygula = (tur: 'all' | '7gun' | 'buAy' | 'son3Ay' | 'buYil') => {
        const bugun = new Date();
        const yyyyMmDd = (d: Date) => d.toISOString().split('T')[0];

        setSayfa(0);
        if (tur === 'all') {
            setBaslangicTarihi('');
            setBitisTarihi('');
        } else if (tur === '7gun') {
            const bas = new Date();
            bas.setDate(bugun.getDate() - 7);
            setBaslangicTarihi(yyyyMmDd(bas));
            setBitisTarihi(yyyyMmDd(bugun));
        } else if (tur === 'buAy') {
            const bas = new Date(bugun.getFullYear(), bugun.getMonth(), 1);
            setBaslangicTarihi(yyyyMmDd(bas));
            setBitisTarihi(yyyyMmDd(bugun));
        } else if (tur === 'son3Ay') {
            const bas = new Date();
            bas.setMonth(bugun.getMonth() - 3);
            setBaslangicTarihi(yyyyMmDd(bas));
            setBitisTarihi(yyyyMmDd(bugun));
        } else if (tur === 'buYil') {
            const bas = new Date(bugun.getFullYear(), 0, 1);
            setBaslangicTarihi(yyyyMmDd(bas));
            setBitisTarihi(yyyyMmDd(bugun));
        }
    };

    // Filtreleri Temizle
    const filtreleriTemizle = () => {
        setBaslangicTarihi('');
        setBitisTarihi('');
        setAnaBirimLokasyonId('');
        setLokasyonId('');
        setKategoriId('');
        setYapilanIslemId('');
        setKondisyonId('');
        setPersonelId('');
        setBarkod('');
        setUrunAdi('');
        setSayfa(0);
        setSearchParams({});
    };

    // Raporu Oluştur (Filtreleri Uygula) Butonu Tıklanması
    const handleRaporuOlustur = (e: React.FormEvent) => {
        e.preventDefault();
        setSayfa(0);
        raporVerileriniGetir();
    };

    // Kolon Seçimi Değiştirme
    const toggleKolon = (alan: ServisRaporExportAlan) => {
        setSeciliKolonlar((prev) =>
            prev.includes(alan) ? prev.filter((a) => a !== alan) : [...prev, alan]
        );
    };

    const tumKolonlariSec = () => {
        setSeciliKolonlar(TUM_KOLONLAR.map((k) => k.alan));
    };

    const varsayilanKolonlariSec = () => {
        setSeciliKolonlar(TUM_KOLONLAR.filter((k) => k.varsayilan).map((k) => k.alan));
    };

    const tumKolonlariKaldir = () => {
        setSeciliKolonlar([]);
    };

    // Dışa Aktarma İndirme Fonksiyonu
    const exportIndir = async (format: 'EXCEL' | 'PDF') => {
        if (seciliKolonlar.length === 0) {
            alert('Lütfen raporda bulunmasını istediğiniz en az bir kolon seçin.');
            return;
        }

        setExportYukleniyor(format);
        try {
            const requestPayload: ServisRaporExportRequest = {
                format,
                alanlar: seciliKolonlar,
                filtre: {
                    baslangicTarihi: baslangicTarihi || undefined,
                    bitisTarihi: bitisTarihi || undefined,
                    anaBirimLokasyonId: anaBirimLokasyonId ? Number(anaBirimLokasyonId) : undefined,
                    lokasyonId: lokasyonId ? Number(lokasyonId) : undefined,
                    kategoriId: kategoriId ? Number(kategoriId) : undefined,
                    yapilanIslemId: yapilanIslemId ? Number(yapilanIslemId) : undefined,
                    kondisyonId: kondisyonId ? Number(kondisyonId) : undefined,
                    personelId: personelId ? Number(personelId) : undefined,
                    barkod: barkod.trim() || undefined,
                    urunAdi: urunAdi.trim() || undefined,
                },
            };

            const fallbackName = format === 'EXCEL' ? 'rapor.xlsx' : 'rapor.pdf';
            await api.downloadPost('/rapor/servis-export', requestPayload, fallbackName);
        } catch (err) {
            alert(err instanceof ApiError ? err.message : 'Dışa aktarma sırasında hata oluştu.');
        } finally {
            setExportYukleniyor(null);
        }
    };

    const tarihFormatla = (tarihStr: string) => {
        if (!tarihStr) return '-';
        const d = new Date(tarihStr);
        return d.toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <div className="p-8 h-full flex flex-col overflow-y-auto space-y-6">

            {/* Üst Başlık */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                        <BarChart3 className="text-blue-600" size={28} />
                        Raporlar
                    </h1>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={raporVerileriniGetir}
                        disabled={yukleniyor}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 font-medium text-sm rounded-lg hover:bg-blue-100 transition-colors"
                    >
                        <RefreshCw size={16} className={yukleniyor ? 'animate-spin' : ''} />
                        Yenile
                    </button>
                </div>
            </div>

            {/* Hata Bildirimi */}
            {hata && (
                <div className="bg-red-50 border border-red-100 rounded-lg p-4 flex items-center gap-3 text-sm text-red-700 shadow-sm">
                    <AlertCircle size={20} className="text-red-500 shrink-0" />
                    <span>{hata}</span>
                </div>
            )}

            {/* BÖLÜM 1: GELİŞMİŞ FİLTRELEME PANELİ */}
            <form onSubmit={handleRaporuOlustur} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                    <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
                        <Filter size={18} className="text-blue-600" />
                        Filtreler
                    </h2>

                    {/* Hızlı Tarih Butonları */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => hizliTarihUygula('all')}
                            className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
                        >
                            Tüm Zamanlar
                        </button>
                        <button
                            type="button"
                            onClick={() => hizliTarihUygula('7gun')}
                            className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
                        >
                            Son 7 Gün
                        </button>
                        <button
                            type="button"
                            onClick={() => hizliTarihUygula('buAy')}
                            className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
                        >
                            Bu Ay
                        </button>
                        <button
                            type="button"
                            onClick={() => hizliTarihUygula('son3Ay')}
                            className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
                        >
                            Son 3 Ay
                        </button>
                        <button
                            type="button"
                            onClick={() => hizliTarihUygula('buYil')}
                            className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
                        >
                            Bu Yıl
                        </button>
                    </div>
                </div>

                {/* Filtre Giriş Alanları Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">

                    {/* Başlangıç Tarihi */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Calendar size={14} className="text-gray-400" />
                            Başlangıç Tarihi
                        </label>
                        <input
                            type="date"
                            value={baslangicTarihi}
                            onChange={(e) => {
                                setBaslangicTarihi(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        />
                    </div>

                    {/* Bitiş Tarihi */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Calendar size={14} className="text-gray-400" />
                            Bitiş Tarihi
                        </label>
                        <input
                            type="date"
                            value={bitisTarihi}
                            onChange={(e) => {
                                setBitisTarihi(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        />
                    </div>

                    {/* Fakülte */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Building2 size={14} className="text-gray-400" />
                            Fakülte
                        </label>
                        <select
                            value={anaBirimLokasyonId}
                            onChange={(e) => {
                                setAnaBirimLokasyonId(e.target.value);
                                setLokasyonId('');
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        >
                            <option value="">Tümü</option>
                            {anaBirimLokasyonlar.map((lok) => (
                                <option key={lok.id} value={lok.id}>
                                    {lok.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Alt Birim */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Building2 size={14} className="text-gray-400" />
                            Alt Birim
                        </label>
                        <select
                            value={lokasyonId}
                            onChange={(e) => {
                                setLokasyonId(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        >
                            <option value="">Tümü</option>
                            {altLokasyonlar.map((lok) => (
                                <option key={lok.id} value={lok.id}>
                                    {lok.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Kategori */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Layers size={14} className="text-gray-400" />
                            Kategori
                        </label>
                        <select
                            value={kategoriId}
                            onChange={(e) => {
                                setKategoriId(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        >
                            <option value="">Tümü</option>
                            {kategoriler.map((kat) => (
                                <option key={kat.id} value={kat.id}>
                                    {kat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Yapılan İşlem */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Wrench size={14} className="text-gray-400" />
                            Yapılan İşlem
                        </label>
                        <select
                            value={yapilanIslemId}
                            onChange={(e) => {
                                setYapilanIslemId(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        >
                            <option value="">Tümü</option>
                            {yapilanIslemDegerleri.map((ld) => (
                                <option key={ld.id} value={ld.id}>
                                    {ld.deger}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Nitelik (Standart ListeDeğeri: Sıfır Alınmış, 2. El, vb.) */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Tag size={14} className="text-gray-400" />
                            Nitelik
                        </label>
                        <select
                            value={kondisyonId}
                            onChange={(e) => {
                                setKondisyonId(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        >
                            <option value="">Tümü</option>
                            {kondisyonDegerleri.map((kd) => (
                                <option key={kd.id} value={kd.id}>
                                    {kd.deger}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Zimmetli Personel */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <User size={14} className="text-gray-400" />
                            Personel
                        </label>
                        <select
                            value={personelId}
                            onChange={(e) => {
                                setPersonelId(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        >
                            <option value="">Tümü</option>
                            {personeller.map((per) => (
                                <option key={per.id} value={per.id}>
                                    {per.ad} {per.soyad} ({per.sicilNo})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Barkod Arama */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Search size={14} className="text-gray-400" />
                            Barkod
                        </label>
                        <input
                            type="text"
                            placeholder="Barkod girin..."
                            value={barkod}
                            onChange={(e) => {
                                setBarkod(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        />
                    </div>

                    {/* Demirbaş / Model Arama */}
                    <div className="sm:col-span-2 md:col-span-1 lg:col-span-3">
                        <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                            <Search size={14} className="text-gray-400" />
                            Demirbaş / Model Adı
                        </label>
                        <input
                            type="text"
                            placeholder="Model, marka veya cihaz adı..."
                            value={urunAdi}
                            onChange={(e) => {
                                setUrunAdi(e.target.value);
                                setSayfa(0);
                            }}
                            className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                        />
                    </div>

                </div>

                {/* Filtre Aksiyon Butonları (Hemen Filtrelerin Altında) */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <div className="text-xs text-gray-500">
                        {raporSonuc ? `Toplam ${raporSonuc.toplamKayitSayisi} kayıt bulundu.` : ''}
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={filtreleriTemizle}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                        >
                            <X size={14} />
                            Filtreleri Temizle
                        </button>

                        <button
                            type="submit"
                            disabled={yukleniyor}
                            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                        >
                            <Search size={14} />
                            Raporu Oluştur
                        </button>
                    </div>
                </div>
            </form>

            {/* BÖLÜM 2: RAPOR DETAY TABLOSU */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <h2 className="text-base font-bold text-gray-900">
                            Sonuçlar
                        </h2>
                        <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-blue-100">
                            Toplam {raporSonuc?.toplamKayitSayisi ?? 0} Kayıt
                        </span>
                    </div>

                    {/* Sayfa Boyutu Seçici */}
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                        <span>Sayfa Başına:</span>
                        <select
                            value={sayfaBoyutu}
                            onChange={(e) => {
                                setSayfaBoyutu(Number(e.target.value));
                                setSayfa(0);
                            }}
                            className="border border-gray-200 rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                    </div>
                </div>

                {/* Tablo */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="bg-gray-50/70 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider">
                                <th className="p-3.5">İşlem Tarihi</th>
                                <th className="p-3.5">Barkod</th>
                                <th className="p-3.5">Demirbaş</th>
                                <th className="p-3.5">Kategori</th>
                                <th className="p-3.5">Fakülte / Alt Birim</th>
                                <th className="p-3.5">Yapılan İşlemler</th>
                                <th className="p-3.5">Nitelik</th>
                                <th className="p-3.5">Zimmetli Personel</th>
                                <th className="p-3.5">İşlemi Yapan</th>
                                <th className="p-3.5 text-center">Detay</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {yukleniyor && (
                                <tr>
                                    <td colSpan={10} className="p-8 text-center text-gray-400">
                                        Rapor verileri yükleniyor...
                                    </td>
                                </tr>
                            )}

                            {!yukleniyor && (!raporSonuc || raporSonuc.icerik.length === 0) && (
                                <tr>
                                    <td colSpan={10} className="p-8 text-center text-gray-400">
                                        Kayıt bulunamadı.
                                    </td>
                                </tr>
                            )}

                            {!yukleniyor && raporSonuc && raporSonuc.icerik.map((item) => (
                                <tr key={item.servisId} className="hover:bg-blue-50/30 transition-colors">
                                    <td className="p-3.5 text-gray-600 whitespace-nowrap font-medium">
                                        {tarihFormatla(item.islemTarihi)}
                                    </td>
                                    <td className="p-3.5 whitespace-nowrap font-mono font-bold text-blue-600">
                                        <Link
                                            to={`/envanter/${item.barkod}`}
                                            className="hover:underline flex items-center gap-1"
                                            title="Demirbaş Detayına Git"
                                        >
                                            {item.barkod}
                                            <ExternalLink size={12} className="text-gray-400" />
                                        </Link>
                                    </td>
                                    <td className="p-3.5 font-medium text-gray-900 max-w-xs truncate" title={item.urunAdi}>
                                        {item.urunAdi || '-'}
                                    </td>
                                    <td className="p-3.5 text-gray-700 whitespace-nowrap">
                                        {item.kategoriSnapshot || '-'}
                                    </td>
                                    <td className="p-3.5 text-gray-700 whitespace-nowrap">
                                        <div className="font-semibold">{item.fakulteSnapshot || '-'}</div>
                                        {item.altBirimSnapshot && item.altBirimSnapshot !== item.fakulteSnapshot && (
                                            <div className="text-[11px] text-gray-400">{item.altBirimSnapshot}</div>
                                        )}
                                    </td>
                                    <td className="p-3.5">
                                        <div className="flex flex-wrap gap-1 max-w-xs">
                                            {item.yapilanIslemler && item.yapilanIslemler.length > 0 ? (
                                                item.yapilanIslemler.map((islem, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100 whitespace-nowrap"
                                                    >
                                                        {islem}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-gray-400">-</span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-3.5 whitespace-nowrap">
                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-slate-50 text-slate-700 border-slate-200">
                                            {item.kondisyon || '-'}
                                        </span>
                                    </td>
                                    <td className="p-3.5 text-gray-700 whitespace-nowrap">
                                        {item.personelSnapshot || '-'}
                                    </td>
                                    <td className="p-3.5 text-gray-600 whitespace-nowrap">
                                        {item.islemYapanKullanici || '-'}
                                    </td>
                                    <td className="p-3.5 text-center whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => setSeciliDetay(item)}
                                            className="px-2.5 py-1 bg-gray-100 hover:bg-blue-100 hover:text-blue-700 text-gray-700 rounded text-[11px] font-medium transition-colors"
                                        >
                                            İncele
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Sayfalama Barı */}
                {raporSonuc && raporSonuc.toplamSayfaSayisi > 1 && (
                    <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                        <div>
                            Sayfa <span className="font-bold">{raporSonuc.sayfaNo + 1}</span> / {raporSonuc.toplamSayfaSayisi}
                            <span className="ml-2 text-gray-400">
                                (Toplam {raporSonuc.toplamKayitSayisi} kayıt)
                            </span>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setSayfa(0)}
                                disabled={raporSonuc.ilkSayfa}
                                className="p-1.5 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                title="İlk Sayfa"
                            >
                                <ChevronsLeft size={16} />
                            </button>
                            <button
                                onClick={() => setSayfa((p) => Math.max(0, p - 1))}
                                disabled={raporSonuc.ilkSayfa}
                                className="p-1.5 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                title="Önceki Sayfa"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button
                                onClick={() => setSayfa((p) => Math.min(raporSonuc.toplamSayfaSayisi - 1, p + 1))}
                                disabled={raporSonuc.sonSayfa}
                                className="p-1.5 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                title="Sonraki Sayfa"
                            >
                                <ChevronRight size={16} />
                            </button>
                            <button
                                onClick={() => setSayfa(raporSonuc.toplamSayfaSayisi - 1)}
                                disabled={raporSonuc.sonSayfa}
                                className="p-1.5 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                title="Son Sayfa"
                            >
                                <ChevronsRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* BÖLÜM 3: DIŞA AKTARMA (EXPORT) VE KOLON SEÇİCİ */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                    <div>
                        <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
                            <FileSpreadsheet size={18} className="text-emerald-600" />
                            Rapor Alanları
                        </h2>
                    </div>

                    {/* Kısayol Butonları */}
                    <div className="flex items-center gap-2 text-xs">
                        <button
                            type="button"
                            onClick={tumKolonlariSec}
                            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded transition-colors"
                        >
                            Tümünü Seç
                        </button>
                        <button
                            type="button"
                            onClick={varsayilanKolonlariSec}
                            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded transition-colors"
                        >
                            Varsayılan
                        </button>
                        <button
                            type="button"
                            onClick={tumKolonlariKaldir}
                            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded transition-colors"
                        >
                            Tümünü Kaldır
                        </button>
                    </div>
                </div>

                {/* Kolon Checkbox Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
                    {TUM_KOLONLAR.map((kolon) => {
                        const secili = seciliKolonlar.includes(kolon.alan);
                        return (
                            <label
                                key={kolon.alan}
                                onClick={() => toggleKolon(kolon.alan)}
                                className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer select-none transition-all ${
                                    secili
                                        ? 'bg-blue-50/70 border-blue-200 text-blue-900 font-semibold'
                                        : 'bg-gray-50/50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                {secili ? (
                                    <CheckSquare size={16} className="text-blue-600 shrink-0" />
                                ) : (
                                    <Square size={16} className="text-gray-400 shrink-0" />
                                )}
                                <span className="truncate">{kolon.baslik}</span>
                            </label>
                        );
                    })}
                </div>

                {/* İndirme Butonları */}
                <div className="pt-3 flex flex-col sm:flex-row items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => exportIndir('EXCEL')}
                        disabled={exportYukleniyor !== null}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-colors shadow-sm disabled:opacity-50"
                    >
                        <FileSpreadsheet size={16} />
                        {exportYukleniyor === 'EXCEL' ? 'Excel Hazırlanıyor...' : 'Excel İndir'}
                    </button>

                    <button
                        type="button"
                        onClick={() => exportIndir('PDF')}
                        disabled={exportYukleniyor !== null}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-lg transition-colors shadow-sm disabled:opacity-50"
                    >
                        <FileText size={16} />
                        {exportYukleniyor === 'PDF' ? 'PDF Hazırlanıyor...' : 'PDF İndir'}
                    </button>
                </div>
            </div>

            {/* DETAY İNCELEME MODALI */}
            {seciliDetay && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
                            <div>
                                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                    <Wrench size={18} className="text-blue-600" />
                                    Servis Kaydı Detayı
                                </h3>
                                <p className="text-xs text-gray-500 font-mono mt-0.5">
                                    Barkod: {seciliDetay.barkod} · {tarihFormatla(seciliDetay.islemTarihi)}
                                </p>
                            </div>
                            <button
                                onClick={() => setSeciliDetay(null)}
                                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 text-xs">
                            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-100">
                                <div>
                                    <span className="text-gray-400 block mb-0.5">Demirbaş:</span>
                                    <span className="font-semibold text-gray-900">{seciliDetay.urunAdi || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-400 block mb-0.5">Kategori:</span>
                                    <span className="font-semibold text-gray-900">{seciliDetay.kategoriSnapshot || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-400 block mb-0.5">Fakülte:</span>
                                    <span className="font-semibold text-gray-900">{seciliDetay.fakulteSnapshot || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-400 block mb-0.5">Alt Birim:</span>
                                    <span className="font-semibold text-gray-900">{seciliDetay.altBirimSnapshot || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-400 block mb-0.5">Nitelik:</span>
                                    <span className="font-semibold text-gray-900">{seciliDetay.kondisyon || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-400 block mb-0.5">Zimmetli Personel:</span>
                                    <span className="font-semibold text-gray-900">{seciliDetay.personelSnapshot || '-'}</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">İşlem Bilgileri</h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <span className="text-gray-500 block">İşlemi Yapan:</span>
                                        <span className="font-medium text-gray-900">{seciliDetay.islemYapanKullanici || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 block">Teknisyen:</span>
                                        <span className="font-medium text-gray-900">{seciliDetay.teknisyenAdi || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 block">Geldiği Yer:</span>
                                        <span className="font-medium text-gray-900">{seciliDetay.geldigiYer || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 block">EBYS Evrak No:</span>
                                        <span className="font-mono text-gray-900">{seciliDetay.ebysEvrakNo || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 block">EBYS Cevap No:</span>
                                        <span className="font-mono text-gray-900">{seciliDetay.ebysCevapNo || '-'}</span>
                                    </div>
                                </div>
                            </div>

                            {seciliDetay.genelNot && (
                                <div>
                                    <span className="text-gray-500 block mb-1 font-semibold">Genel Servis Notu:</span>
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200/80 text-gray-800 leading-relaxed font-mono text-[11px] whitespace-pre-wrap">
                                        {seciliDetay.genelNot}
                                    </div>
                                </div>
                            )}

                            <div>
                                <span className="text-gray-500 block mb-1 font-semibold">Yapılan İşlemler:</span>
                                <div className="flex flex-wrap gap-1.5">
                                    {seciliDetay.yapilanIslemler.map((islem, idx) => (
                                        <span key={idx} className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 font-medium border border-blue-100 flex items-center gap-1">
                                            <Check size={12} className="text-blue-600" />
                                            {islem}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t border-gray-100 bg-gray-50/60 flex justify-between items-center">
                            <Link
                                to={`/envanter/${seciliDetay.barkod}`}
                                className="text-blue-600 hover:text-blue-700 font-semibold text-xs flex items-center gap-1"
                            >
                                Demirbaş Sayfasına Git <ExternalLink size={12} />
                            </Link>
                            <button
                                type="button"
                                onClick={() => setSeciliDetay(null)}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium text-xs rounded-lg transition-colors"
                            >
                                Kapat
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
