import { useEffect, useMemo, useState } from 'react';
import {
    Monitor, PackageOpen, Wrench, Users, Trash2, Clock, ArrowRight, AlertCircle, CheckCircle2,
    PieChart as PieChartIcon, BarChart3, Repeat,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
    PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { api, ApiError } from '../lib/api';
import { buildTwoLevelTree } from '../utils/hierarchyTree';
import { alanDegisikligiEtiketi } from '../utils/islemTipEtiketleri';
import type {
    Category, DashboardOzetResponse, EnvanterHareketi, EnvanterKalemi,
    IslemTipi, UrunKatalog, SikArizalananCihazItem, ServisIstatistikResponse
} from '../types';

const ISLEM_ETIKETLERI: Record<IslemTipi, string> = {
    ZIMMETLEME: 'Zimmetleme',
    IADE: 'İade Alındı',
    YER_DEGISIMI: 'Yer Değişimi',
    TAMIRE_GONDERME: 'Bakıma Gönderildi',
    HURDAYA_AYIRMA: 'Hurdaya Ayrıldı',
    HURDADAN_GERI_ALMA: 'Hurdadan Geri Alındı',
    SARF_MALZEME_GONDERIMI: 'Sarf Malzeme Gönderimi',
    STOK_GIRISI: 'Sarf Malzeme Stok Girişi',
    SARF_MALZEME_KULLANIMI: 'Sarf Malzeme Kullanımı',
    BILGI_GUNCELLEME: 'Bilgi Güncellemesi',
    KAYIT_OLUSTURULDU: 'Kayıt Oluşturuldu',
    ALAN_DEGISTI: 'Alan Değişikliği',
};

const ISLEM_RENK: Record<IslemTipi, string> = {
    ZIMMETLEME: 'text-blue-600 bg-blue-50',
    IADE: 'text-emerald-600 bg-emerald-50',
    YER_DEGISIMI: 'text-purple-600 bg-purple-50',
    TAMIRE_GONDERME: 'text-orange-600 bg-orange-50',
    HURDAYA_AYIRMA: 'text-red-600 bg-red-50',
    HURDADAN_GERI_ALMA: 'text-emerald-600 bg-emerald-50',
    SARF_MALZEME_GONDERIMI: 'text-cyan-600 bg-cyan-50',
    STOK_GIRISI: 'text-teal-600 bg-teal-50',
    SARF_MALZEME_KULLANIMI: 'text-amber-600 bg-amber-50',
    BILGI_GUNCELLEME: 'text-gray-600 bg-gray-100',
    KAYIT_OLUSTURULDU: 'text-green-600 bg-green-50',
    ALAN_DEGISTI: 'text-indigo-600 bg-indigo-50',
};

const EN_BUYUK_DILIM_SAYISI = 8;
const PIE_RENKLERI = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#94a3b8'];

interface DagilimVerisi {
    id: number | null;
    name: string;
    value: number;
}

function enBuyukNVeDiger(sayac: Map<number, { name: string; count: number }>, n: number): DagilimVerisi[] {
    const siralanmis = Array.from(sayac.entries())
        .map(([id, v]) => ({ id, name: v.name, value: v.count }))
        .sort((a, b) => b.value - a.value);

    if (siralanmis.length <= n) return siralanmis;

    const enBuyukler = siralanmis.slice(0, n);
    const digerToplam = siralanmis.slice(n).reduce((toplam, x) => toplam + x.value, 0);
    return [...enBuyukler, { id: null, name: 'Diğer', value: digerToplam }];
}

export default function Dashboard() {
    const navigate = useNavigate();

    const [ozet, setOzet] = useState<DashboardOzetResponse | null>(null);
    const [envanter, setEnvanter] = useState<EnvanterKalemi[]>([]);
    const [hareketler, setHareketler] = useState<EnvanterHareketi[]>([]);
    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    const [urunKataloglari, setUrunKataloglari] = useState<UrunKatalog[]>([]);
    const [sikArizalananlar, setSikArizalananlar] = useState<SikArizalananCihazItem[]>([]);
    const [servisIstatistik, setServisIstatistik] = useState<ServisIstatistikResponse | null>(null);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    useEffect(() => {
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<DashboardOzetResponse>('/rapor/dashboard'),
            api.get<EnvanterKalemi[]>('/envanter/liste'),
            api.get<EnvanterHareketi[]>('/hareket/liste'),
            api.get<Category[]>('/kategori/liste'),
            api.get<UrunKatalog[]>('/katalog/liste'),
            api.get<SikArizalananCihazItem[]>('/rapor/sik-arizalanan-cihazlar?esik=3'),
            api.get<ServisIstatistikResponse>('/rapor/servis-istatistikleri'),
        ])
            .then(([ozetData, envanterData, hareketData, kategoriData, katalogData, sikData, istatistikData]) => {
                setOzet(ozetData);
                setEnvanter(envanterData);
                setHareketler(hareketData);
                setKategoriler(kategoriData);
                setUrunKataloglari(katalogData);
                setSikArizalananlar(sikData);
                setServisIstatistik(istatistikData);
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Dashboard verileri yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    }, []);

    const sonIslemler = useMemo(() => hareketler.slice(0, 5), [hareketler]);

    // Sarf malzeme kategorisine göre stok dağılımı — aynı kategori altındaki farklı ürünlerin
    // (ör. "HDMI Kablo", "HDMI Kablo (1.5m)") stokları tek dilimde toplanır.
    const sarfMalzemeDagilimi = useMemo(() => {
        const sayac = new Map<number, { name: string; count: number }>();
        urunKataloglari.forEach((urun) => {
            if (urun.kategori.tip !== 'SARF_MALZEME') return;
            const mevcut = sayac.get(urun.kategori.id);
            const adet = urun.stokAdedi ?? 0;
            if (mevcut) mevcut.count += adet;
            else sayac.set(urun.kategori.id, { name: urun.kategori.name, count: adet });
        });
        return enBuyukNVeDiger(sayac, EN_BUYUK_DILIM_SAYISI);
    }, [urunKataloglari]);

    // Lokasyon grafiği "Tüm cihazlar" yerine belirli bir cihaz türüyle (ör. sadece
    // Masaüstü Bilgisayar/"kasa" ya da sadece Monitör) sınırlandırılabilir.
    const [lokasyonKategoriFiltre, setLokasyonKategoriFiltre] = useState('');

    // Bu filtre sadece EnvanterKalemi'si olan (barkodlu) cihazlar için anlamlı —
    // sarf malzeme kategorileri (barkodsuz, lokasyon bazlı takip edilmiyor) hariç tutulur.
    const kategoriAgaci = useMemo(
        () => buildTwoLevelTree(kategoriler.filter((k) => k.tip !== 'SARF_MALZEME')),
        [kategoriler],
    );

    // Kök bir kategori seçildiğinde altındaki tüm alt kategorilerin cihazlarını da
    // kapsaması için (Envanter sayfasındaki kategori filtresiyle aynı mantık).
    const secilenLokasyonKategoriPath = useMemo(() => {
        if (!lokasyonKategoriFiltre) return null;
        return kategoriler.find((k) => String(k.id) === lokasyonKategoriFiltre)?.path ?? null;
    }, [lokasyonKategoriFiltre, kategoriler]);

    const lokasyonDagilimi = useMemo(() => {
        const sayac = new Map<number, { name: string; count: number }>();
        envanter.forEach((cihaz) => {
            // Hurdaya ayrılmış cihazlar artık fiziksel/kullanılabilir olmadığı için son
            // bulundukları lokasyonun sayısına dahil edilmemeli — aksi halde "o birimde şu
            // kadar cihaz var" grafiği gerçekte kullanımdan kalkmış cihazları da sayar.
            if (cihaz.durum === 'HURDA') return;
            const lok = cihaz.lokasyon;
            if (!lok) return;
            if (secilenLokasyonKategoriPath) {
                const p = cihaz.urunKatalog?.kategori?.path;
                if (!p || (p !== secilenLokasyonKategoriPath && !p.startsWith(`${secilenLokasyonKategoriPath}.`))) return;
            }
            const mevcut = sayac.get(lok.id);
            if (mevcut) mevcut.count += 1;
            else sayac.set(lok.id, { name: lok.name, count: 1 });
        });
        return enBuyukNVeDiger(sayac, EN_BUYUK_DILIM_SAYISI);
    }, [envanter, secilenLokasyonKategoriPath]);



    return (
        <div className="p-8 h-full flex flex-col overflow-y-auto">

            {hata && (
                <div className="mb-6 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center gap-2 text-sm text-red-700 shadow-sm">
                    <AlertCircle size={18} className="text-red-500 shrink-0" />
                    <span>{hata}</span>
                </div>
            )}

            {/* Üst İstatistik Kartları — her biri Envanter Listesi'ne ilgili filtreyle götürür */}
            <div className="grid grid-cols-5 gap-6 mb-8">

                <Link
                    to="/envanter"
                    className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4 hover:shadow-md hover:border-blue-300 transition-all cursor-pointer"
                >
                    <div className="p-4 bg-blue-50 text-blue-600 rounded-lg"><Monitor size={24} /></div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Toplam Demirbaş</p>
                        <h3 className="text-2xl font-bold text-gray-900">{yukleniyor || !ozet ? '-' : ozet.toplamCihazSayisi}</h3>
                    </div>
                </Link>

                <Link
                    to="/envanter?durum=DEPODA"
                    className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4 hover:shadow-md hover:border-amber-300 transition-all cursor-pointer"
                >
                    <div className="p-4 bg-amber-50 text-amber-600 rounded-lg"><PackageOpen size={24} /></div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Depoda</p>
                        <h3 className="text-2xl font-bold text-gray-900">{yukleniyor || !ozet ? '-' : ozet.depodakiCihazSayisi}</h3>
                    </div>
                </Link>

                <Link
                    to="/envanter?durum=KULLANIMDA"
                    className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4 hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer"
                >
                    <div className="p-4 bg-emerald-50 text-emerald-600 rounded-lg"><Users size={24} /></div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Zimmetli</p>
                        <h3 className="text-2xl font-bold text-gray-900">{yukleniyor || !ozet ? '-' : ozet.zimmetliCihazSayisi}</h3>
                    </div>
                </Link>

                <Link
                    to="/envanter?durum=BAKIMDA"
                    className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4 hover:shadow-md hover:border-orange-300 transition-all cursor-pointer"
                >
                    <div className="p-4 bg-orange-50 text-orange-600 rounded-lg"><Wrench size={24} /></div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Bakımda</p>
                        <h3 className="text-2xl font-bold text-gray-900">{yukleniyor || !ozet ? '-' : ozet.bakimdakiCihazSayisi}</h3>
                    </div>
                </Link>

                <Link
                    to="/envanter?durum=HURDA"
                    className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4 hover:shadow-md hover:border-gray-400 transition-all cursor-pointer"
                >
                    <div className="p-4 bg-gray-100 text-gray-600 rounded-lg"><Trash2 size={24} /></div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Hurda</p>
                        <h3 className="text-2xl font-bold text-gray-900">{yukleniyor || !ozet ? '-' : ozet.hurdaCihazSayisi}</h3>
                    </div>
                </Link>

            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">

                {/* SOL TARAF: Son Yapılan İşlemler */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                    <div className="flex justify-between items-center p-6 border-b border-gray-100">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                            <Clock size={20} className="text-blue-500" />
                            Son Yapılan İşlemler
                        </h3>

                        <Link to="/hareketler" className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors">
                            Tümünü Gör <ArrowRight size={16} />
                        </Link>
                    </div>
                    <div className="p-2 flex-1">
                            {yukleniyor && <p className="p-6 text-gray-400 text-sm">Yükleniyor...</p>}
                            {!yukleniyor && sonIslemler.length === 0 && (
                                <p className="p-6 text-gray-400 text-sm">Henüz işlem kaydı yok.</p>
                            )}
                            {!yukleniyor && sonIslemler.length > 0 && (
                                <table className="w-full text-left text-sm">
                                    <tbody className="divide-y divide-gray-100">
                                    {sonIslemler.map((h) => {
                                        const cihazAdi = h.envanterKalemi
                                            ? [h.envanterKalemi.urunKatalog?.marka, h.envanterKalemi.urunKatalog?.model ?? h.envanterKalemi.urunKatalog?.ad].filter(Boolean).join(' ')
                                            : h.urunKatalog?.ad;
                                        const ikinciSatir = h.envanterKalemi
                                            ? (h.islemTipi === 'SARF_MALZEME_KULLANIMI' && h.urunKatalog
                                                ? `${h.envanterKalemi.barkod} · ${h.urunKatalog.ad} (${h.adet} adet)`
                                                : h.envanterKalemi.barkod)
                                            : `${h.adet} adet`;
                                        return (
                                            <tr
                                                key={h.id}
                                                onClick={() => h.envanterKalemi && navigate(`/envanter/${h.envanterKalemi.barkod}`)}
                                                className={`transition-colors ${h.envanterKalemi ? 'hover:bg-gray-50 cursor-pointer' : ''}`}
                                            >
                                                <td className="p-4 w-48 align-top">
                                                    <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border border-transparent whitespace-nowrap ${h.islemTipi === 'ALAN_DEGISTI' ? ISLEM_RENK.ALAN_DEGISTI : ISLEM_RENK[h.islemTipi]}`}>
                                                        {h.islemTipi === 'ALAN_DEGISTI' ? alanDegisikligiEtiketi(h.alanAdi) : ISLEM_ETIKETLERI[h.islemTipi]}
                                                    </span>
                                                </td>
                                                <td className="p-4 align-top">
                                                    <div className="font-bold text-gray-800">{cihazAdi || ikinciSatir}</div>
                                                    <div className="text-xs text-gray-400 mt-1">
                                                        {cihazAdi && (
                                                            <span>
                                                                {h.islemTipi === 'ALAN_DEGISTI' ? `${ikinciSatir} · ${h.eskiDegerMetin} → ${h.yeniDegerMetin}` : ikinciSatir}
                                                            </span>
                                                        )}
                                                        {h.islemYapan?.username && <span>{cihazAdi ? ' · ' : ''}İşlemi yapan: {h.islemYapan.username}</span>}
                                                    </div>
                                                </td>
                                                <td className="p-4 text-right text-gray-500 font-medium whitespace-nowrap align-top">
                                                    {new Date(h.islemTarihi).toLocaleString('tr-TR')}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            )}
                    </div>
                </div>

                {/* SAĞ TARAF: Sık Arızalanan Cihazlar & En Sık Yapılan İşlemler */}
                <div className="flex flex-col gap-6">

                    {/* Sık Arızalanan Cihazlar (ServisKaydi Bazlı) */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                <Repeat size={18} className="text-red-500" />
                                Sık Arızalanan Cihazlar
                            </h3>
                            <span className="text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-full">
                                ≥ 3 Servis Kaydı
                            </span>
                        </div>
                        <div className="p-5 flex-1 flex flex-col gap-2.5">
                            {yukleniyor && <p className="text-gray-400 text-xs">Yükleniyor...</p>}

                            {!yukleniyor && sikArizalananlar.length === 0 && (
                                <div className="bg-emerald-50 border border-emerald-100 p-3.5 rounded-lg">
                                    <h4 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 mb-0.5">
                                        <CheckCircle2 size={14} /> Sık arızalanan cihaz bulunmuyor
                                    </h4>
                                    <p className="text-[11px] text-emerald-700 leading-relaxed">
                                        3 ve üzeri servis kaydı bulunan aktif bir cihaz bulunmuyor.
                                    </p>
                                </div>
                            )}

                            {!yukleniyor && sikArizalananlar.length > 0 && (
                                <ul className="space-y-2">
                                    {sikArizalananlar.slice(0, 4).map((c) => (
                                        <li key={c.cihazId}>
                                            <Link
                                                to={`/envanter/${c.barkod}`}
                                                className="block bg-red-50/70 border border-red-100 hover:border-red-300 p-2.5 rounded-lg transition-colors"
                                            >
                                                <div className="flex justify-between items-center gap-2">
                                                    <span className="text-xs font-bold text-red-900 truncate">
                                                        {c.urunAdi || c.barkod}
                                                    </span>
                                                    <span className="text-[11px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                                                        {c.servisSayisi}x Servis
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-red-600 mt-0.5 flex items-center gap-2">
                                                    <span className="font-mono">{c.barkod}</span>
                                                    <span>·</span>
                                                    <span>Son Servis: {new Date(c.sonServisTarihi).toLocaleDateString('tr-TR')}</span>
                                                </p>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    {/* En Sık Yapılan Servis İşlemleri (Drill-down Destekli) */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                <Wrench size={18} className="text-blue-500" />
                                En Sık Yapılan Servis İşlemleri
                            </h3>
                            <Link to="/raporlar" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                                Raporlar <ArrowRight size={14} />
                            </Link>
                        </div>
                        <div className="p-5 flex-1">
                            {yukleniyor && <p className="text-gray-400 text-xs">Yükleniyor...</p>}

                            {!yukleniyor && (!servisIstatistik || servisIstatistik.islemDagilimi.length === 0) && (
                                <p className="text-xs text-gray-400">Henüz servis işlemi kaydı yok.</p>
                            )}

                            {!yukleniyor && servisIstatistik && servisIstatistik.islemDagilimi.length > 0 && (
                                <div className="space-y-2">
                                    {servisIstatistik.islemDagilimi.slice(0, 4).map((islem) => (
                                        <Link
                                            key={islem.islemId}
                                            to={`/raporlar?yapilanIslemId=${islem.islemId}`}
                                            className="flex items-center justify-between p-2.5 bg-blue-50/50 hover:bg-blue-100/60 border border-blue-100 rounded-lg text-xs transition-colors group"
                                            title="Detay raporunu incelemek için tıklayın"
                                        >
                                            <span className="font-medium text-slate-800 group-hover:text-blue-800 truncate mr-2">
                                                {islem.islemAdi}
                                            </span>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                                                    {islem.adet} adet
                                                </span>
                                                <ArrowRight size={12} className="text-blue-400 group-hover:text-blue-600" />
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                </div>

            </div>

            {/* Kategori / Lokasyon Dağılım Grafikleri */}
            <div className="grid grid-cols-2 gap-6">

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                    <div className="p-6 border-b border-gray-100">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                            <PieChartIcon size={20} className="text-purple-500" />
                            Sarf Malzeme Stok Dağılımı
                        </h3>
                    </div>
                    <div className="p-6 flex-1 flex items-center gap-4">
                        {yukleniyor && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
                        {!yukleniyor && sarfMalzemeDagilimi.length === 0 && <p className="text-gray-400 text-sm">Gösterilecek veri yok.</p>}
                        {!yukleniyor && sarfMalzemeDagilimi.length > 0 && (
                            <>
                                <div className="shrink-0 w-[220px] h-[260px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={sarfMalzemeDagilimi}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={90}
                                                isAnimationActive={false}
                                            >
                                                {sarfMalzemeDagilimi.map((entry, idx) => (
                                                    <Cell
                                                        key={entry.name}
                                                        fill={PIE_RENKLERI[idx % PIE_RENKLERI.length]}
                                                        cursor={entry.id ? 'pointer' : 'default'}
                                                        onClick={() => entry.id && navigate(`/sarf-malzemeler?kategori=${entry.id}`)}
                                                    />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(value: number) => [`${value} adet`, 'Stok']} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <ul className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm min-w-0">
                                    {sarfMalzemeDagilimi.map((veri, idx) => (
                                        <li
                                            key={veri.name}
                                            onClick={() => veri.id && navigate(`/sarf-malzemeler?kategori=${veri.id}`)}
                                            className={`flex items-center gap-2 min-w-0 ${veri.id ? 'cursor-pointer hover:underline text-blue-700' : 'text-gray-700'}`}
                                        >
                                            <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_RENKLERI[idx % PIE_RENKLERI.length] }} />
                                            <span className="truncate">{veri.name} ({veri.value} adet)</span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                    <div className="p-6 border-b border-gray-100 flex items-center justify-between gap-4">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 shrink-0">
                            <BarChart3 size={20} className="text-blue-500" />
                            Lokasyona Göre Dağılım
                        </h3>
                        <select
                            value={lokasyonKategoriFiltre}
                            onChange={(e) => setLokasyonKategoriFiltre(e.target.value)}
                            className="border border-gray-200 rounded-md px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[55%]"
                        >
                            <option value="">Tüm kategoriler</option>
                            {kategoriAgaci.map((kok) => (
                                kok.children.length > 0 ? (
                                    <optgroup key={kok.item.id} label={kok.item.name}>
                                        {kok.children.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </optgroup>
                                ) : (
                                    <option key={kok.item.id} value={kok.item.id}>{kok.item.name}</option>
                                )
                            ))}
                        </select>
                    </div>
                    <div className="p-6 flex-1">
                        {yukleniyor && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
                        {!yukleniyor && lokasyonDagilimi.length === 0 && <p className="text-gray-400 text-sm">Gösterilecek veri yok.</p>}
                        {!yukleniyor && lokasyonDagilimi.length > 0 && (
                            <ResponsiveContainer width="100%" height={280}>
                                <BarChart data={lokasyonDagilimi} layout="vertical" margin={{ left: 12, right: 24 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" allowDecimals={false} />
                                    <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                                    <Tooltip />
                                    <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                                        {lokasyonDagilimi.map((entry) => (
                                            <Cell
                                                key={entry.name}
                                                fill="#3b82f6"
                                                cursor={entry.id ? 'pointer' : 'default'}
                                                onClick={() => {
                                                    if (!entry.id) return;
                                                    const params = new URLSearchParams({ lokasyon: String(entry.id) });
                                                    if (lokasyonKategoriFiltre) params.set('kategori', lokasyonKategoriFiltre);
                                                    navigate(`/envanter?${params.toString()}`);
                                                }}
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>

            </div>

        </div>
    );
}
