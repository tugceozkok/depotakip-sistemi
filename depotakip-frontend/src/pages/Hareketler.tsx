import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, User, Download, Filter, FileText, MapPin, AlertCircle, Tag, CheckCircle2 } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import LokasyonIkiAsamaliSecici from '../components/LokasyonIkiAsamaliSecici';
import Pagination, { SAYFA_BOYUTU } from '../components/Pagination';
import DisaAktarDrawer, { type DisaAktarSutunu } from '../components/DisaAktarDrawer';
import { alanDegisikligiEtiketi } from '../utils/islemTipEtiketleri';
import { disaAktarCsv } from '../utils/csvExport';
import { disaAktarPdf } from '../utils/pdfExport';
import { useListeDegerleri } from '../hooks/useListeDegerleri';
import type { EnvanterHareketi, IslemTipi, Location, Personel } from '../types';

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
    // Tablodaki İşlem Türü hücresinde ayrı ele alınıyor (alanAdi/eskiDegerMetin/yeniDegerMetin
    // ile dinamik gösteriliyor) — bu etiket sadece filtre dropdown'ında görünür.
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

export default function Hareketler() {
    const navigate = useNavigate();
    const [hareketler, setHareketler] = useState<EnvanterHareketi[]>([]);
    const [lokasyonlar, setLokasyonlar] = useState<Location[]>([]);
    const [personeller, setPersoneller] = useState<Personel[]>([]);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [baslangicTarihi, setBaslangicTarihi] = useState('');
    const [bitisTarihi, setBitisTarihi] = useState('');
    const [lokasyonFiltre, setLokasyonFiltre] = useState('');
    const [personelFiltre, setPersonelFiltre] = useState('');
    // "Alan Değişikliği" (ALAN_DEGISTI) tek bir işlem tipi ama alanAdi'na göre çok farklı
    // olaylar (durum güncellendi, zimmetleme değişti vb.) taşıyor — bunları filtrede tek bir
    // kovaya değil, ayrı seçilebilir seçeneklere böleriz. Bileşik değer: "ALAN_DEGISTI:<alanAdi>".
    const [islemTuruFiltre, setIslemTuruFiltre] = useState('');
    const [durumFiltre, setDurumFiltre] = useState('');
    const [etiketFiltre, setEtiketFiltre] = useState('');
    const [sayfa, setSayfa] = useState(1);
    const [isDisaAktarDrawerOpen, setIsDisaAktarDrawerOpen] = useState(false);
    const { degerler: durumDegerleri } = useListeDegerleri('DURUM', false);
    const { degerler: etiketDegerleri } = useListeDegerleri('YAPILAN_ISLEMLER', false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca hareket/lokasyon/personel verilerini çeker
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<EnvanterHareketi[]>('/hareket/liste'),
            api.get<Location[]>('/lokasyon/liste?sadeceAktifler=false'),
            api.get<Personel[]>('/personel/liste?sadeceAktifler=false'),
        ])
            .then(([hareketData, lokasyonData, personelData]) => {
                setHareketler(hareketData);
                setLokasyonlar(lokasyonData);
                setPersoneller(personelData);
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Hareket geçmişi yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    }, []);

    // Lokasyon hiyerarşik olduğundan (ör. "muhendislik_fakultesi.bilgisayar_muhendisligi"),
    // bir Birim (kök/fakülte) seçildiğinde altındaki tüm Altbirimlerin (bölümlerin) kayıtlarını da kapsamalı.
    const secilenLokasyonPath = useMemo(() => {
        if (!lokasyonFiltre) return null;
        return lokasyonlar.find((l) => String(l.id) === lokasyonFiltre)?.path ?? null;
    }, [lokasyonFiltre, lokasyonlar]);

    // Filtre dropdown'ında görünecek, verideki gerçek ALAN_DEGISTI kayıtlarından türetilen
    // alanAdi listesi — sabit/varsayımsal bir liste yerine gerçekten var olan değerleri gösterir.
    const alanAdiSecenekleri = useMemo(() => {
        const setler = new Set<string>();
        hareketler.forEach((h) => {
            if (h.islemTipi === 'ALAN_DEGISTI' && h.alanAdi) setler.add(h.alanAdi);
        });
        return Array.from(setler).sort((a, b) => a.localeCompare(b, 'tr'));
    }, [hareketler]);

    const filtrelenenHareketler = useMemo(() => {
        return hareketler.filter((h) => {
            if (baslangicTarihi && h.islemTarihi < baslangicTarihi) return false;
            if (bitisTarihi && h.islemTarihi.slice(0, 10) > bitisTarihi) return false;
            if (secilenLokasyonPath) {
                // Sarf malzeme hareketlerinde envanterKalemi olmadığı için gönderildiği lokasyona bakılır
                const p = h.envanterKalemi?.lokasyon?.path ?? h.yeniLokasyon?.path;
                if (!p || (p !== secilenLokasyonPath && !p.startsWith(`${secilenLokasyonPath}.`))) return false;
            }
            if (personelFiltre) {
                const eslesenPersonel = String(h.yeniPersonel?.id) === personelFiltre || String(h.eskiPersonel?.id) === personelFiltre;
                if (!eslesenPersonel) return false;
            }
            if (islemTuruFiltre) {
                if (islemTuruFiltre.startsWith('ALAN_DEGISTI:')) {
                    const alanAdi = islemTuruFiltre.slice('ALAN_DEGISTI:'.length);
                    if (h.islemTipi !== 'ALAN_DEGISTI' || h.alanAdi !== alanAdi) return false;
                } else if (h.islemTipi !== islemTuruFiltre) {
                    return false;
                }
            }
            if (durumFiltre && h.envanterKalemi?.kondisyon !== durumFiltre) return false;
            if (etiketFiltre && !h.yapilanIslemler?.includes(etiketFiltre)) return false;
            return true;
        });
    }, [hareketler, baslangicTarihi, bitisTarihi, secilenLokasyonPath, personelFiltre, islemTuruFiltre, durumFiltre, etiketFiltre]);

    const toplamSayfa = Math.max(1, Math.ceil(filtrelenenHareketler.length / SAYFA_BOYUTU));
    const gosterilenSayfa = Math.min(sayfa, toplamSayfa);
    const sayfalanmisHareketler = filtrelenenHareketler.slice(
        (gosterilenSayfa - 1) * SAYFA_BOYUTU,
        gosterilenSayfa * SAYFA_BOYUTU,
    );

    const handleFiltrele = () => setSayfa(1);

    // Dışa Aktar drawer'ında seçilebilen sütunlar — key'ler satirDegerleriOlustur'daki
    // Record anahtarlarıyla birebir eşleşmeli.
    const DISA_AKTAR_SUTUNLARI: DisaAktarSutunu[] = [
        { key: 'tarih', label: 'Tarih / Saat' },
        { key: 'islemTuru', label: 'İşlem Türü' },
        { key: 'detay', label: 'Detay' },
        { key: 'etiket', label: 'Yapılan İşlem Etiketi' },
        { key: 'cihazUrun', label: 'Cihaz / Ürün' },
        { key: 'barkod', label: 'Barkod' },
        { key: 'personel', label: 'İlgili Personel' },
        { key: 'lokasyon', label: 'Lokasyon' },
        { key: 'durum', label: 'Nitelik' },
        { key: 'ebysNo', label: 'EBYS Evrak No' },
        { key: 'teslimEden', label: 'Teslim Eden' },
        { key: 'islemYapan', label: 'İşlemi Yapan' },
    ];

    const satirDegerleriOlustur = (h: EnvanterHareketi): Record<string, string> => {
        const ilgiliPersonel = h.yeniPersonel ?? h.eskiPersonel;
        const islemTuru = h.islemTipi === 'ALAN_DEGISTI' ? alanDegisikligiEtiketi(h.alanAdi) : ISLEM_ETIKETLERI[h.islemTipi];
        const detay = h.islemTipi === 'ALAN_DEGISTI'
            ? `${h.eskiDegerMetin ?? ''} → ${h.yeniDegerMetin ?? ''}`
            : h.islemTipi === 'SARF_MALZEME_KULLANIMI' && h.urunKatalog
                ? `${h.urunKatalog.ad} (${h.adet} adet)`
                : '';
        const cihazUrun = h.envanterKalemi
            ? [h.envanterKalemi.urunKatalog?.marka, h.envanterKalemi.urunKatalog?.model ?? h.envanterKalemi.urunKatalog?.ad].filter(Boolean).join(' ')
            : h.urunKatalog?.ad ?? '';
        return {
            tarih: new Date(h.islemTarihi).toLocaleString('tr-TR'),
            islemTuru,
            detay,
            etiket: h.yapilanIslemler && h.yapilanIslemler.length > 0 ? Array.from(h.yapilanIslemler).join(', ') : '',
            cihazUrun,
            barkod: h.envanterKalemi?.barkod ?? '',
            personel: ilgiliPersonel ? `${ilgiliPersonel.ad} ${ilgiliPersonel.soyad}` : '',
            lokasyon: h.yeniLokasyon?.name ?? h.envanterKalemi?.lokasyon?.name ?? '',
            durum: h.envanterKalemi?.kondisyon ?? '',
            ebysNo: h.ebysNo ?? '',
            teslimEden: h.teslimEdenAdSoyad ?? '',
            islemYapan: h.islemYapan?.username ?? '',
        };
    };

    const handleDisaAktar = (seciliAnahtarlar: string[], format: 'excel' | 'pdf') => {
        const seciliSutunlar = DISA_AKTAR_SUTUNLARI.filter((s) => seciliAnahtarlar.includes(s.key));
        const basliklar = seciliSutunlar.map((s) => s.label);
        const satirlar = filtrelenenHareketler.map((h) => {
            const degerler = satirDegerleriOlustur(h);
            return seciliSutunlar.map((s) => degerler[s.key] ?? '');
        });
        const dosyaAdiOnEki = `hareket-gecmisi-${new Date().toISOString().slice(0, 10)}`;
        if (format === 'pdf') {
            disaAktarPdf(`${dosyaAdiOnEki}.pdf`, 'Hareket Geçmişi Raporu', basliklar, satirlar);
        } else {
            disaAktarCsv(`${dosyaAdiOnEki}.csv`, basliklar, satirlar);
        }
    };

    return (
        <div className="p-8 h-full flex flex-col overflow-y-auto">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Hareket Geçmişi</h1>
                </div>
                <button
                    onClick={() => setIsDisaAktarDrawerOpen(true)}
                    disabled={filtrelenenHareketler.length === 0}
                    className="flex items-center gap-2 border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                    <Download size={16} />
                    Dışa Aktar
                </button>
            </div>

            {/* Gelişmiş Filtreleme Alanı */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
                <div className="flex items-center gap-2 mb-4 text-sm font-bold text-gray-700 border-b pb-2">
                    <Filter size={16} className="text-blue-500" />
                    Filtreler
                </div>

                <div className="flex flex-wrap gap-4 items-end">

                    {/* Tarih Filtreleri */}
                    <div className="flex gap-2 bg-gray-50 p-2 rounded-lg border border-gray-100">
                        <div className="flex flex-col flex-1 min-w-[150px]">
                            <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                                <Calendar size={12} /> Başlangıç Tarihi
                            </label>
                            <input
                                type="date"
                                value={baslangicTarihi}
                                onChange={(e) => setBaslangicTarihi(e.target.value)}
                                className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            />
                        </div>
                        <div className="flex flex-col flex-1 min-w-[150px]">
                            <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                                <Calendar size={12} /> Bitiş Tarihi
                            </label>
                            <input
                                type="date"
                                value={bitisTarihi}
                                onChange={(e) => setBitisTarihi(e.target.value)}
                                className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 border-l-2 border-l-gray-300 transition-colors"
                            />
                        </div>
                    </div>

                    {/* Lokasyon Filtresi */}
                    <div className="flex flex-col flex-1 min-w-[180px]">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                            <MapPin size={12} /> Lokasyon
                        </label>
                        <LokasyonIkiAsamaliSecici
                            lokasyonlar={lokasyonlar}
                            value={lokasyonFiltre}
                            onChange={setLokasyonFiltre}
                            fakulteBosEtiket="Tüm Fakülteler"
                            bolumBosEtiket="Tüm Bölümler"
                            zorunluBolum={false}
                            selectClassName="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                        />
                    </div>

                    {/* Personel ve İşlem Türü */}
                    <div className="flex flex-col flex-1 min-w-[160px]">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                            <User size={12} /> Personel
                        </label>
                        <select
                            value={personelFiltre}
                            onChange={(e) => setPersonelFiltre(e.target.value)}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
                        >
                            <option value="">Tümü</option>
                            {personeller.map((p) => (
                                <option key={p.id} value={p.id}>{p.ad} {p.soyad}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col flex-1 min-w-[160px]">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                            <FileText size={12} /> İşlem Türü
                        </label>
                        <select
                            value={islemTuruFiltre}
                            onChange={(e) => setIslemTuruFiltre(e.target.value)}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
                        >
                            <option value="">Tümü</option>
                            {(Object.keys(ISLEM_ETIKETLERI) as IslemTipi[])
                                .filter((tip) => tip !== 'ALAN_DEGISTI')
                                .map((tip) => (
                                    <option key={tip} value={tip}>{ISLEM_ETIKETLERI[tip]}</option>
                                ))}
                            {alanAdiSecenekleri.map((alanAdi) => (
                                <option key={alanAdi} value={`ALAN_DEGISTI:${alanAdi}`}>
                                    {alanDegisikligiEtiketi(alanAdi)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col flex-1 min-w-[160px]">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                            <CheckCircle2 size={12} /> Nitelik
                        </label>
                        <select
                            value={durumFiltre}
                            onChange={(e) => setDurumFiltre(e.target.value)}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
                        >
                            <option value="">Tümü</option>
                            {durumDegerleri.map((d) => (
                                <option key={d.id} value={d.deger}>{d.deger}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col flex-1 min-w-[160px]">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Tag size={12} /> Yapılan İşlem Etiketi
                        </label>
                        <select
                            value={etiketFiltre}
                            onChange={(e) => setEtiketFiltre(e.target.value)}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
                        >
                            <option value="">Tümü</option>
                            {etiketDegerleri.map((d) => (
                                <option key={d.id} value={d.deger}>{d.deger}</option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={handleFiltrele}
                        className="bg-brand-dark hover:bg-slate-800 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors shadow-sm h-[38px] flex items-center gap-2"
                    >
                        <Search size={16} />
                        Filtrele
                    </button>
                </div>
            </div>

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center gap-2 text-sm text-red-700 shadow-sm">
                    <AlertCircle size={18} className="text-red-500 shrink-0" />
                    <span>{hata}</span>
                </div>
            )}

            <div className="bg-white flex-1 rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50/50 text-gray-500 font-medium border-b border-gray-200">
                        <tr>
                            <th className="px-6 py-4">Tarih / Saat</th>
                            <th className="px-6 py-4">İşlem Türü</th>
                            <th className="px-6 py-4">Cihaz & Barkod</th>
                            <th className="px-6 py-4">İlgili Personel</th>
                            <th className="px-6 py-4">Lokasyon</th>
                            <th className="px-6 py-4">EBYS Evrak No</th>
                            <th className="px-6 py-4">Teslim Eden</th>
                            <th className="px-6 py-4">İşlemi Yapan</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {yukleniyor && (
                            <tr>
                                <td colSpan={8} className="px-6 py-8 text-center text-gray-400">Yükleniyor...</td>
                            </tr>
                        )}

                        {!yukleniyor && sayfalanmisHareketler.length === 0 && (
                            <tr>
                                <td colSpan={8} className="px-6 py-8 text-center text-gray-400">Kayıt bulunamadı.</td>
                            </tr>
                        )}

                        {!yukleniyor && sayfalanmisHareketler.map((h) => {
                            const ilgiliPersonel = h.yeniPersonel ?? h.eskiPersonel;
                            return (
                                <tr
                                    key={h.id}
                                    onClick={() => h.envanterKalemi && navigate(`/envanter/${h.envanterKalemi.barkod}`)}
                                    className={`hover:bg-gray-50/50 transition-colors ${h.envanterKalemi ? 'cursor-pointer' : ''}`}
                                >
                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-700">
                                        {new Date(h.islemTarihi).toLocaleString('tr-TR')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {h.islemTipi === 'ALAN_DEGISTI' ? (
                                            <>
                                                <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${ISLEM_RENK.ALAN_DEGISTI}`}>
                                                    {alanDegisikligiEtiketi(h.alanAdi)}
                                                </span>
                                                <div className="text-xs text-gray-500 mt-1 max-w-[180px] truncate" title={`${h.eskiDegerMetin} → ${h.yeniDegerMetin}`}>
                                                    {h.eskiDegerMetin} → {h.yeniDegerMetin}
                                                </div>
                                            </>
                                        ) : (
                                            <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${ISLEM_RENK[h.islemTipi]}`}>
                                                {ISLEM_ETIKETLERI[h.islemTipi]}
                                            </span>
                                        )}
                                        {h.bakimTuru && <div className="text-xs text-gray-400 mt-1">{h.bakimTuru}</div>}
                                        {h.hurdaSebebi && <div className="text-xs text-gray-400 mt-1 max-w-[160px] truncate" title={h.hurdaSebebi}>{h.hurdaSebebi}</div>}
                                        {h.islemTipi === 'SARF_MALZEME_KULLANIMI' && h.envanterKalemi && h.urunKatalog && (
                                            <div className="text-xs text-gray-400 mt-1">{h.urunKatalog.ad} ({h.adet} adet)</div>
                                        )}
                                        {h.yapilanIslemler && h.yapilanIslemler.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-1 max-w-[180px]">
                                                {h.yapilanIslemler.map((etiket) => (
                                                    <span key={etiket} className="px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-medium">{etiket}</span>
                                                ))}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        {h.envanterKalemi ? (
                                            <>
                                                <div className="font-semibold text-gray-900">
                                                    {[h.envanterKalemi.urunKatalog?.marka, h.envanterKalemi.urunKatalog?.model ?? h.envanterKalemi.urunKatalog?.ad].filter(Boolean).join(' ')}
                                                </div>
                                                <div className="text-xs text-gray-400">{h.envanterKalemi.barkod}</div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="font-semibold text-gray-900">{h.urunKatalog?.ad}</div>
                                                <div className="text-xs text-gray-400">
                                                    {h.adet} adet
                                                    {(h.urunKatalog?.marka || h.urunKatalog?.model) && ` · ${[h.urunKatalog?.marka, h.urunKatalog?.model].filter(Boolean).join(' ')}`}
                                                </div>
                                            </>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-gray-800">
                                        {ilgiliPersonel ? `${ilgiliPersonel.ad} ${ilgiliPersonel.soyad}` : <span className="text-gray-400 font-normal">Atanmamış</span>}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-gray-600">
                                        {h.yeniLokasyon?.name ?? h.envanterKalemi?.lokasyon?.name ?? '-'}
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">
                                        {h.ebysNo ?? '-'}
                                        {h.ebysCevapNo && <div className="text-xs text-gray-400">Cvp: {h.ebysCevapNo}</div>}
                                    </td>
                                    <td className="px-6 py-4">
                                        {h.teslimEdenAdSoyad ? (
                                            <>
                                                <div className="font-medium text-gray-800">{h.teslimEdenAdSoyad}</div>
                                                {h.teslimEdenBolumu && <div className="text-xs text-gray-400">{h.teslimEdenBolumu.name}</div>}
                                            </>
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">{h.islemYapan?.username}</td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>

                <div className="border-t border-gray-200 p-4 flex items-center justify-between text-sm text-gray-500 bg-gray-50/30 mt-auto">
                    <span>
                        Toplam {filtrelenenHareketler.length} kayıttan{' '}
                        {filtrelenenHareketler.length === 0 ? 0 : (gosterilenSayfa - 1) * SAYFA_BOYUTU + 1}-
                        {Math.min(gosterilenSayfa * SAYFA_BOYUTU, filtrelenenHareketler.length)} arası gösteriliyor
                    </span>
                    <Pagination sayfa={gosterilenSayfa} toplamSayfa={toplamSayfa} onSayfaDegistir={setSayfa} />
                </div>
            </div>

            <DisaAktarDrawer
                isOpen={isDisaAktarDrawerOpen}
                onClose={() => setIsDisaAktarDrawerOpen(false)}
                baslik="Hareket Geçmişi"
                sutunlar={DISA_AKTAR_SUTUNLARI}
                kayitSayisi={filtrelenenHareketler.length}
                onDisaAktar={handleDisaAktar}
            />

        </div>
    );
}
