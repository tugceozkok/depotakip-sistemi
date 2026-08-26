import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle, Clock, ArrowRightLeft, Cpu, Pencil, Trash2, Check, X as XIcon, Link2, Wrench } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { KATEGORI_OZELLIK_SABLONU } from '../utils/teknikOzellikSemasi';
import { alanDegisikligiEtiketi } from '../utils/islemTipEtiketleri';
import type { CihazDurumu, EnvanterHareketi, EnvanterKalemi, IslemTipi, ServisKaydiResponse, TeknikOzellikAlani } from '../types';

const KONDISYON_RENKLERI: Record<string, string> = {
    'Sıfır Alınmış': 'bg-emerald-100 text-emerald-700',
    '2. El': 'bg-blue-100 text-blue-700',
    'Hurda': 'bg-gray-200 text-gray-600',
};
const KONDISYON_VARSAYILAN_RENK = 'bg-gray-100 text-gray-600';

const DURUM_ETIKETLERI: Record<CihazDurumu, string> = {
    DEPODA: 'Depoda',
    KULLANIMDA: 'Zimmetli',
    BAKIMDA: 'Bakımda',
    HURDA: 'Hurda',
};

const DURUM_STIL: Record<CihazDurumu, string> = {
    DEPODA: 'text-amber-700',
    KULLANIMDA: 'text-emerald-700',
    BAKIMDA: 'text-orange-700',
    HURDA: 'text-gray-500',
};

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
    // Aşağıdaki render mantığında ayrı ele alınıyor (bkz. Hareket Geçmişi listesi),
    // bu etiket kullanılmıyor — sadece Record<IslemTipi, string> tipini tamamlamak için.
    ALAN_DEGISTI: 'Alan Değişikliği',
};

const ISLEM_RENK: Record<IslemTipi, string> = {
    ZIMMETLEME: 'text-blue-700 bg-blue-50 border-blue-200',
    IADE: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    YER_DEGISIMI: 'text-purple-700 bg-purple-50 border-purple-200',
    TAMIRE_GONDERME: 'text-orange-700 bg-orange-50 border-orange-200',
    HURDAYA_AYIRMA: 'text-red-700 bg-red-50 border-red-200',
    HURDADAN_GERI_ALMA: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    SARF_MALZEME_GONDERIMI: 'text-cyan-700 bg-cyan-50 border-cyan-200',
    STOK_GIRISI: 'text-teal-700 bg-teal-50 border-teal-200',
    SARF_MALZEME_KULLANIMI: 'text-amber-700 bg-amber-50 border-amber-200',
    BILGI_GUNCELLEME: 'text-gray-700 bg-gray-100 border-gray-200',
    KAYIT_OLUSTURULDU: 'text-green-700 bg-green-50 border-green-200',
    ALAN_DEGISTI: 'text-indigo-700 bg-indigo-50 border-indigo-200',
};

export default function CihazDetay() {
    const { barkod } = useParams<{ barkod: string }>();
    const navigate = useNavigate();

    const [cihaz, setCihaz] = useState<EnvanterKalemi | null>(null);
    const [gecmis, setGecmis] = useState<EnvanterHareketi[]>([]);
    const [takiliBilesenler, setTakiliBilesenler] = useState<EnvanterKalemi[]>([]);
    const [servisGecmisi, setServisGecmisi] = useState<ServisKaydiResponse[]>([]);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);
    const [silOnayi, setSilOnayi] = useState(false);
    const [silHatasi, setSilHatasi] = useState<string | null>(null);
    const [bilesenCikariliyor, setBilesenCikariliyor] = useState(false);
    const [bilesenCikarHatasi, setBilesenCikarHatasi] = useState<string | null>(null);
    const [ozelAlanlar, setOzelAlanlar] = useState<TeknikOzellikAlani[]>([]);

    const fetchVeri = () => {
        if (!barkod) return;
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<EnvanterKalemi>(`/envanter/detay/${barkod}`),
            api.get<EnvanterHareketi[]>(`/hareket/gecmis/${barkod}`),
            api.get<EnvanterKalemi[]>(`/envanter/bilesenler/${barkod}`),
            api.get<ServisKaydiResponse[]>(`/rapor/servis-gecmisi/${barkod}`).catch(() => [] as ServisKaydiResponse[]),
        ])
            .then(([cihazData, gecmisData, bilesenData, servisData]) => {
                setCihaz(cihazData);
                setGecmis(gecmisData);
                setTakiliBilesenler(bilesenData);
                setServisGecmisi(servisData ?? []);

                if (cihazData.urunKatalog?.kategori?.id) {
                    api.get<TeknikOzellikAlani[]>(`/teknik-ozellik-alanlari?kategoriId=${cihazData.urunKatalog.kategori.id}&sadeceAktifler=false`)
                        .then(setOzelAlanlar)
                        .catch(() => {});
                }
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Cihaz bilgileri yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- barkod değişince cihaz verisini yeniden çeker
        fetchVeri();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [barkod]);

    const handleBilesenCikar = async () => {
        if (!cihaz) return;
        setBilesenCikarHatasi(null);
        setBilesenCikariliyor(true);
        try {
            await api.post(`/envanter/${cihaz.id}/bilesen-cikar`);
            fetchVeri();
        } catch (err) {
            setBilesenCikarHatasi(err instanceof ApiError ? err.message : 'Bağlantı kaldırılamadı.');
        } finally {
            setBilesenCikariliyor(false);
        }
    };

    const handleSil = async () => {
        if (!cihaz) return;
        setSilHatasi(null);
        try {
            await api.delete(`/envanter/${cihaz.id}`);
            navigate('/envanter', { replace: true });
        } catch (err) {
            // Örn: cihaz üzerinde hareket veya servis kaydı varsa backend silmeyi reddedip net bir hata mesajı döner
            setSilHatasi(err instanceof ApiError ? err.message : 'Cihaz silinemedi.');
            setSilOnayi(false);
        }
    };

    if (yukleniyor) {
        return <div className="p-8 text-gray-400">Yükleniyor...</div>;
    }

    if (hata || !cihaz) {
        return (
            <div className="p-8">
                <button
                    onClick={() => navigate(-1)}
                    className="mb-4 p-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg transition-colors shadow-sm inline-flex"
                >
                    <ArrowLeft size={20} />
                </button>
                <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-4 flex items-start gap-2">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{hata ?? 'Cihaz bulunamadı.'}</span>
                </div>
            </div>
        );
    }

    const teknikOzellikler = Object.entries(cihaz.urunKatalog?.teknikOzellikler ?? {});
    // Şablonda tanımlı bir alansa veya özel teknik özellik alanıysa okunur etiketini gösterir
    const sablonAlanlari = cihaz.urunKatalog?.kategori?.name ? KATEGORI_OZELLIK_SABLONU[cihaz.urunKatalog.kategori.name] ?? [] : [];
    const ozellikEtiketi = (anahtar: string) => {
        const sablon = sablonAlanlari.find((a) => a.key === anahtar);
        if (sablon) return sablon.label;
        const ozel = ozelAlanlar.find((o) => o.alanAnahtari === anahtar);
        if (ozel) return ozel.alanEtiketi;
        return anahtar;
    };
    const bilesenler = Object.entries(cihaz.bilesenSeriNolari ?? {});
    // Eski akıştan kalma TAMIRE_GONDERME satırları (tarihsel veri) + yeni Servis Kaydı
    // formunun ürettiği "Mevcut Durum: ... → Bakımda" ALAN_DEGISTI satırları birlikte sayılır.
    const bakimSayisi = gecmis.filter((h) => h.islemTipi === 'TAMIRE_GONDERME'
        || (h.islemTipi === 'ALAN_DEGISTI' && h.alanAdi === 'Mevcut Durum' && h.yeniDegerMetin === 'Bakımda')).length;

    return (
        <div className="p-8 h-full flex flex-col overflow-y-auto">

            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg transition-colors shadow-sm"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-900">
                                {[cihaz.urunKatalog?.marka, cihaz.urunKatalog?.model ?? cihaz.urunKatalog?.ad].filter(Boolean).join(' ')}
                            </h1>
                            <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-700">
                                {cihaz.urunKatalog?.kategori?.name}
                            </span>
                        </div>
                        <p className="text-gray-500 mt-1 text-sm">Barkod: {cihaz.barkod}</p>
                    </div>
                </div>

                <div className="flex gap-3">
                    {silOnayi ? (
                        <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                            <span className="text-sm text-red-700 font-medium">Cihaz kalıcı olarak silinsin mi?</span>
                            <button onClick={() => handleSil()} className="p-1.5 text-red-600 hover:bg-red-100 rounded" title="Evet, sil">
                                <Check size={16} />
                            </button>
                            <button onClick={() => setSilOnayi(false)} className="p-1.5 text-gray-500 hover:bg-gray-200 rounded" title="Vazgeç">
                                <XIcon size={16} />
                            </button>
                        </div>
                    ) : (
                        <>
                            <button
                                onClick={() => navigate(`/envanter/${cihaz.barkod}/duzenle`)}
                                className="flex items-center gap-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                            >
                                <Pencil size={18} />
                                Düzenle
                            </button>
                            <button
                                onClick={() => setSilOnayi(true)}
                                className="flex items-center gap-2 border border-gray-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                            >
                                <Trash2 size={18} />
                                Sil
                            </button>
                            <button
                                onClick={() => navigate(`/islemler/servis-kaydi?barkod=${cihaz.barkod}`)}
                                className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                            >
                                <ArrowRightLeft size={18} />
                                Servis Kaydı
                            </button>
                        </>
                    )}
                </div>
            </div>

            {cihaz.takildigiCihaz && (
                <div className="mb-6 bg-blue-50 border border-blue-100 text-blue-800 text-sm rounded-lg p-3 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                        <Link2 size={18} className="shrink-0" />
                        Bu cihaz şu an{' '}
                        <Link to={`/envanter/${cihaz.takildigiCihaz.barkod}`} className="font-semibold underline hover:text-blue-900">
                            {[cihaz.takildigiCihaz.urunKatalog?.marka, cihaz.takildigiCihaz.urunKatalog?.model ?? cihaz.takildigiCihaz.urunKatalog?.ad].filter(Boolean).join(' ')}
                        </Link>{' '}
                        cihazına takılı durumda.
                    </span>
                    <button
                        onClick={handleBilesenCikar}
                        disabled={bilesenCikariliyor}
                        className="shrink-0 text-xs font-semibold text-blue-700 border border-blue-300 rounded px-2.5 py-1 hover:bg-blue-100 disabled:opacity-50"
                    >
                        {bilesenCikariliyor ? 'Kaldırılıyor...' : 'Bu Cihazdan Sök'}
                    </button>
                </div>
            )}

            {bilesenCikarHatasi && (
                <div className="mb-6 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-3 flex items-center gap-2">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{bilesenCikarHatasi}</span>
                </div>
            )}

            {silHatasi && (
                <div className="mb-6 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-3 flex items-center gap-2">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{silHatasi}</span>
                </div>
            )}

            <div className="grid grid-cols-3 gap-6">

                <div className="col-span-2 space-y-6">

                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 border-b pb-2">Temel Kimlik Bilgileri</h3>
                        <div className="grid grid-cols-2 gap-y-6 gap-x-8">
                            <div>
                                <label className="block text-xs text-gray-500 font-medium mb-1">Barkod</label>
                                <p className="font-semibold text-gray-900">{cihaz.barkod}</p>
                            </div>
                            {/* Bileşenlerde (RAM/SSD vb.) Taşınır Kayıt No hiç tutulmuyor — boş etiket göstermek yerine hiç göstermiyoruz */}
                            {cihaz.urunKatalog?.kategori?.tip !== 'BILESEN' && (
                                <div>
                                    <label className="block text-xs text-gray-500 font-medium mb-1">Taşınır Kayıt No (TKN)</label>
                                    <p className="font-semibold text-gray-900">{cihaz.tasinirKayitNo ?? '-'}</p>
                                </div>
                            )}
                            <div>
                                <label className="block text-xs text-gray-500 font-medium mb-1">Seri Numarası</label>
                                <p className="font-semibold text-gray-900">{cihaz.seriNo ?? '-'}</p>
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 font-medium mb-1">Kategori</label>
                                <p className="font-semibold text-gray-900">{cihaz.urunKatalog?.kategori?.name ?? '-'}</p>
                            </div>
                        </div>
                    </div>

                    {teknikOzellikler.length > 0 && (
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 border-b pb-2">Ürün Teknik Özellikleri</h3>
                            <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                                {teknikOzellikler.map(([anahtar, deger]) => (
                                    <div key={anahtar}>
                                        <label className="block text-xs text-gray-500 font-medium mb-1">{ozellikEtiketi(anahtar)}</label>
                                        <p className="font-semibold text-gray-900">{String(deger)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {takiliBilesenler.length > 0 && (
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 border-b pb-2 flex items-center gap-2">
                                <Link2 size={18} className="text-blue-500" /> Takılı Bileşenler
                            </h3>
                            <ul className="space-y-2">
                                {takiliBilesenler.map((b) => (
                                    <li key={b.id}>
                                        <Link
                                            to={`/envanter/${b.barkod}`}
                                            className="flex items-center justify-between gap-4 p-3 bg-gray-50 hover:bg-blue-50 rounded-lg border border-gray-100 hover:border-blue-200 transition-colors"
                                        >
                                            <div>
                                                <span className="font-semibold text-gray-900">
                                                    {[b.urunKatalog?.marka, b.urunKatalog?.model ?? b.urunKatalog?.ad].filter(Boolean).join(' ')}
                                                </span>
                                                <span className="text-xs text-gray-500 ml-2">{b.urunKatalog?.kategori?.name}</span>
                                            </div>
                                            <span className="text-xs text-gray-500">{b.barkod}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {bilesenler.length > 0 && (
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                            <div className="flex justify-between items-center border-b pb-2 mb-4">
                                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                                    <Cpu size={18} className="text-blue-500" /> Diğer Bileşenler (Barkodsuz)
                                </h3>
                            </div>
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-500">
                                <tr>
                                    <th className="px-4 py-2 rounded-l-lg">Bileşen Türü</th>
                                    <th className="px-4 py-2 rounded-r-lg">Seri Numarası / Model</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                {bilesenler.map(([ad, deger]) => (
                                    <tr key={ad}>
                                        <td className="px-4 py-3 font-medium">{ad}</td>
                                        <td className="px-4 py-3 text-gray-600">{String(deger)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Servis Geçmişi */}
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center justify-between border-b pb-2 mb-4">
                            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                                <Wrench size={18} className="text-blue-600" /> Servis Geçmişi
                            </h3>
                            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                                {servisGecmisi.length} Servis Kaydı
                            </span>
                        </div>

                        {servisGecmisi.length === 0 ? (
                            <p className="text-sm text-gray-400">Henüz servis kaydı bulunmuyor.</p>
                        ) : (
                            <ul className="space-y-4">
                                {servisGecmisi.map((s) => (
                                    <li key={s.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                                                        Servis #{s.id}
                                                    </span>
                                                    <span className="text-xs font-semibold text-gray-700">
                                                        {s.anaBirimAdiSnapshot ? `${s.anaBirimAdiSnapshot} → ${s.lokasyonAdiSnapshot}` : s.lokasyonAdiSnapshot}
                                                    </span>
                                                </div>
                                                {s.personelAdiSnapshot && (
                                                    <p className="text-xs text-gray-600 mt-1">
                                                        Zimmetli: <strong>{s.personelAdiSnapshot}</strong>
                                                    </p>
                                                )}
                                            </div>
                                            <span className="text-xs text-gray-500 whitespace-nowrap">
                                                {new Date(s.islemTarihi).toLocaleString('tr-TR')}
                                            </span>
                                        </div>

                                        {/* Seçilen Standart Yapılan İşlemler */}
                                        {((s.yapilanIslemAdlari && s.yapilanIslemAdlari.length > 0) || (s.yapilanIslemler && s.yapilanIslemler.length > 0)) && (
                                            <div className="pt-1">
                                                <p className="text-xs text-gray-500 font-medium mb-1">Yapılan İşlemler:</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {(s.yapilanIslemAdlari ?? s.yapilanIslemler ?? []).map((islemAdi) => (
                                                        <span
                                                            key={islemAdi}
                                                            className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold"
                                                        >
                                                            ✓ {islemAdi}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Meta Bilgiler */}
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 pt-1 border-t border-slate-200/50">
                                            {s.teknisyenAdi && <span>Teknisyen: <strong className="text-gray-700">{s.teknisyenAdi}</strong></span>}
                                            {(s.islemYapan?.username || s.islemYapanKullanici) && (
                                                <span>İşlemi Yapan: <strong className="text-gray-700">{s.islemYapan?.username ?? s.islemYapanKullanici}</strong></span>
                                            )}
                                            {s.geldigiYer && <span>Geldiği Yer: <strong className="text-gray-700">{s.geldigiYer}</strong></span>}
                                            {s.ebysEvrakNo && <span>EBYS No: <strong className="text-gray-700">{s.ebysEvrakNo}</strong></span>}
                                            {s.ebysCevapNo && <span>EBYS Cevap: <strong className="text-gray-700">{s.ebysCevapNo}</strong></span>}
                                            {s.durumSonrasi && <span>Sonraki Durum: <strong className="text-gray-700">{s.durumSonrasi}</strong></span>}
                                        </div>

                                        {s.genelNot && (
                                            <p className="text-xs text-gray-600 bg-white p-2 rounded border border-gray-100 italic">
                                                Not: {s.genelNot}
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 border-b pb-2 flex items-center gap-2">
                            <Clock size={18} className="text-blue-500" /> Hareket Geçmişi
                        </h3>
                        {gecmis.length === 0 ? (
                            <p className="text-sm text-gray-400">Henüz hareket kaydı bulunmuyor.</p>
                        ) : (
                            <ul className="space-y-3">
                                {gecmis.map((h) => (
                                    <li key={h.id} className="flex items-start justify-between gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                        <div className="flex-1">
                                            {h.islemTipi === 'ALAN_DEGISTI' ? (
                                                <>
                                                    <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border mb-1 ${ISLEM_RENK.ALAN_DEGISTI}`}>
                                                        {alanDegisikligiEtiketi(h.alanAdi)}
                                                    </span>
                                                    <p className="text-sm text-gray-700">{h.eskiDegerMetin} → {h.yeniDegerMetin}</p>
                                                </>
                                            ) : (
                                                <>
                                                    <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border mb-1 ${ISLEM_RENK[h.islemTipi]}`}>
                                                        {ISLEM_ETIKETLERI[h.islemTipi]}
                                                    </span>
                                                    <p className="text-sm text-gray-700">
                                                        {h.yeniPersonel && <>Personel: <strong>{h.yeniPersonel.ad} {h.yeniPersonel.soyad}</strong> </>}
                                                        {h.yeniLokasyon && <>Lokasyon: <strong>{h.yeniLokasyon.name}</strong> </>}
                                                    </p>
                                                    {h.bakimTuru && <p className="text-xs text-gray-500 mt-1">Bakım Türü: <strong className="text-gray-700">{h.bakimTuru}</strong></p>}
                                                    {h.hurdaSebebi && <p className="text-xs text-gray-500 mt-1">Hurdaya Ayırma Sebebi: <strong className="text-gray-700">{h.hurdaSebebi}</strong></p>}
                                                    {h.islemTipi === 'SARF_MALZEME_KULLANIMI' && h.urunKatalog && (
                                                        <p className="text-sm text-gray-700">
                                                            Kullanılan Parça: <strong>{h.urunKatalog.ad}</strong> ({h.adet} adet)
                                                        </p>
                                                    )}
                                                </>
                                            )}
                                            {h.yapilanIslemler && h.yapilanIslemler.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {h.yapilanIslemler.map((etiket) => (
                                                        <span key={etiket} className="px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-medium">{etiket}</span>
                                                    ))}
                                                </div>
                                            )}
                                            {h.islemAciklamasi && <p className="text-xs text-gray-500 mt-1">Ek Not: {h.islemAciklamasi}</p>}
                                            {h.aciklama && <p className="text-xs text-gray-500 mt-1">Not: {h.aciklama}</p>}

                                            {(h.ebysNo || h.ebysCevapNo || h.geldigiYer || (h.tekrarSayisi && h.tekrarSayisi > 1)
                                                || h.teslimEdenAdSoyad || h.teslimEdenBolumu) && (
                                                <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1.5 text-xs text-gray-500">
                                                    {h.ebysNo && <span>EBYS Evrak No: <strong className="text-gray-700">{h.ebysNo}</strong></span>}
                                                    {h.ebysCevapNo && <span>EBYS Cevap No: <strong className="text-gray-700">{h.ebysCevapNo}</strong></span>}
                                                    {h.geldigiYer && <span>Geldiği Yer: <strong className="text-gray-700">{h.geldigiYer}</strong></span>}
                                                    {h.tekrarSayisi && h.tekrarSayisi > 1 && <span>Tekrar: <strong className="text-gray-700">{h.tekrarSayisi}. kez</strong></span>}
                                                    {h.teslimEdenAdSoyad && (
                                                        <span>
                                                            Teslim Eden: <strong className="text-gray-700">{h.teslimEdenAdSoyad}</strong>
                                                            {h.teslimEdenTelefon && ` (${h.teslimEdenTelefon})`}
                                                        </span>
                                                    )}
                                                    {h.teslimEdenBolumu && <span>Teslim Eden Bölümü: <strong className="text-gray-700">{h.teslimEdenBolumu.name}</strong></span>}
                                                </div>
                                            )}

                                            <p className="text-xs text-gray-400 mt-1">İşlemi yapan: {h.islemYapan?.username}</p>
                                        </div>
                                        <span className="text-xs text-gray-500 whitespace-nowrap">
                                            {new Date(h.islemTarihi).toLocaleString('tr-TR')}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                </div>

                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 border-b pb-2">Mevcut Durum</h3>

                        <div className="flex items-center gap-3 mb-4">
                            <CheckCircle size={24} className={DURUM_STIL[cihaz.durum]} />
                            <div>
                                <p className={`font-bold ${DURUM_STIL[cihaz.durum]}`}>{DURUM_ETIKETLERI[cihaz.durum]}</p>
                            </div>
                        </div>
                        {cihaz.kondisyon && (
                            <div className="mb-6">
                                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${KONDISYON_RENKLERI[cihaz.kondisyon] ?? KONDISYON_VARSAYILAN_RENK}`}>
                                    Nitelik: {cihaz.kondisyon}
                                </span>
                            </div>
                        )}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs text-gray-500 font-medium mb-1">Zimmetli Personel</label>
                                <p className="font-semibold text-gray-900">
                                    {cihaz.zimmetliPersonel ? `${cihaz.zimmetliPersonel.ad} ${cihaz.zimmetliPersonel.soyad}` : '-'}
                                </p>
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 font-medium mb-1">Mevcut Lokasyon</label>
                                <p className="font-semibold text-gray-900">{cihaz.lokasyon?.name ?? '-'}</p>
                                <p className="text-sm text-gray-500">{cihaz.lokasyon?.path}</p>
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 font-medium mb-1">Toplam Bakım Sayısı</label>
                                <p className="font-semibold text-gray-900">{bakimSayisi} kez</p>
                            </div>
                        </div>
                    </div>

                    {(cihaz.teknisyenAdi || cihaz.yapilanIslemlerNotu || cihaz.genelNot
                        || cihaz.ebysEvrakNo || cihaz.ebysCevapNo || cihaz.bildirimTarihi || cihaz.baslamaTarihi || cihaz.bitisTarihi) && (
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 border-b pb-2">Servis Bilgileri</h3>
                            <div className="space-y-4">
                                {cihaz.teknisyenAdi && (
                                    <div>
                                        <label className="block text-xs text-gray-500 font-medium mb-1">Teknisyen Adı</label>
                                        <p className="font-semibold text-gray-900">{cihaz.teknisyenAdi}</p>
                                    </div>
                                )}
                                {/* Geldiği Yer burada YOK: bu "şu an neresi" sorusuna değil, "en son servis
                                    kaydında nereden geldi" sorusuna cevap — kalıcı bir "mevcut durum" değil,
                                    tarihsel bir bilgi. Zaten Hareket Geçmişi'nde "Geldiği Yer: eski → yeni"
                                    satırıyla doğru şekilde gösteriliyor; burada göstermek eski bir servis
                                    kaydından kalma bilgiyi hâlâ geçerliymiş gibi sunardı (bkz. Mevcut Durum/
                                    Mevcut Lokasyon değiştiği halde Geldiği Yer'in donup kalması sorunu). */}
                                {(cihaz.bildirimTarihi || cihaz.baslamaTarihi || cihaz.bitisTarihi) && (
                                    <div>
                                        <label className="block text-xs text-gray-500 font-medium mb-1">Bildirim / Başlama / Bitiş</label>
                                        <p className="font-semibold text-gray-900">
                                            {[cihaz.bildirimTarihi, cihaz.baslamaTarihi, cihaz.bitisTarihi]
                                                .map((t) => t ? new Date(t).toLocaleDateString('tr-TR') : '-')
                                                .join(' / ')}
                                        </p>
                                    </div>
                                )}
                                {(cihaz.ebysEvrakNo || cihaz.ebysCevapNo) && (
                                    <div>
                                        <label className="block text-xs text-gray-500 font-medium mb-1">EBYS Evrak No / Cevap No</label>
                                        <p className="font-semibold text-gray-900">{cihaz.ebysEvrakNo ?? '-'} / {cihaz.ebysCevapNo ?? '-'}</p>
                                    </div>
                                )}
                                {cihaz.yapilanIslemlerNotu && (
                                    <div>
                                        <label className="block text-xs text-gray-500 font-medium mb-1">Yapılan İşlemler / Notlar</label>
                                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{cihaz.yapilanIslemlerNotu}</p>
                                    </div>
                                )}
                                {cihaz.genelNot && (
                                    <div>
                                        <label className="block text-xs text-gray-500 font-medium mb-1">Genel Not</label>
                                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{cihaz.genelNot}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

            </div>

        </div>
    );
}
