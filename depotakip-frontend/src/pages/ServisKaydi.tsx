import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft, AlertCircle, CheckCircle2, Search, PackageOpen, PackagePlus, PackageMinus, X, Link2,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useRefresh } from '../context/RefreshContext';
import LokasyonIkiAsamaliSecici from '../components/LokasyonIkiAsamaliSecici';
import CokluSecimVeEkleAlani from '../components/CokluSecimVeEkleAlani';
import { ISLEM_ETIKETLERI, DURUM_ETIKETLERI, DURUM_RENKLERI } from '../utils/islemTipEtiketleri';
import type {
    EnvanterKalemi, IslemTipi, Location, Personel, ServisKaydiRequest,
    SarfMalzemeGonderRequest, SarfMalzemeKullanRequest, StokGirisiRequest, UrunKatalog,
} from '../types';

const SARF_ISLEM_TURLERI: IslemTipi[] = ['SARF_MALZEME_KULLANIMI', 'SARF_MALZEME_GONDERIMI', 'STOK_GIRISI'];

interface ParcaSatiri {
    urunKatalogId: number;
    ad: string;
    stok: number;
    adet: number;
}

function cihazEslesiyorMu(cihaz: EnvanterKalemi, terim: string): boolean {
    const alanlar = [cihaz.barkod, cihaz.seriNo, cihaz.tasinirKayitNo, cihaz.urunKatalog?.ad, cihaz.urunKatalog?.marka, cihaz.urunKatalog?.model];
    return alanlar.some((a) => a?.toLowerCase().includes(terim));
}

function sarfMalzemeEslesiyorMu(urun: UrunKatalog, terim: string): boolean {
    const alanlar = [urun.ad, urun.marka, urun.model];
    return alanlar.some((a) => a?.toLowerCase().includes(terim));
}

export default function ServisKaydi() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { triggerEnvanterRefresh } = useRefresh();

    const [envanter, setEnvanter] = useState<EnvanterKalemi[]>([]);
    const [sarfMalzemeler, setSarfMalzemeler] = useState<UrunKatalog[]>([]);
    const [personeller, setPersoneller] = useState<Personel[]>([]);
    const [lokasyonlar, setLokasyonlar] = useState<Location[]>([]);

    const [aramaMetni, setAramaMetni] = useState('');
    const [seciliCihaz, setSeciliCihaz] = useState<EnvanterKalemi | null>(null);
    const [seciliSarf, setSeciliSarf] = useState<UrunKatalog | null>(null);
    const [islemTipi, setIslemTipi] = useState<IslemTipi | ''>('');

    // Servis Kaydı formu (cihaz) — tek ekranda, işlem türü ayrımı yok
    const [birimId, setBirimId] = useState('');
    const [mevcutDurum, setMevcutDurum] = useState<'DEPODA' | 'KULLANIMDA' | 'BAKIMDA' | 'HURDA' | ''>('');
    const [personelId, setPersonelId] = useState('');
    const [geldigiYer, setGeldigiYer] = useState('');
    const [teknisyenAdi, setTeknisyenAdi] = useState('');
    const [yapilanIslemler, setYapilanIslemler] = useState<string[]>([]);
    const [genelNot, setGenelNot] = useState('');
    const [ebysEvrakNo, setEbysEvrakNo] = useState('');
    const [ebysCevapNo, setEbysCevapNo] = useState('');
    const [bildirimTarihi, setBildirimTarihi] = useState('');
    const [baslamaTarihi, setBaslamaTarihi] = useState('');
    const [bitisTarihi, setBitisTarihi] = useState('');
    const [parcalar, setParcalar] = useState<ParcaSatiri[]>([]);
    const [parcaAramaMetni, setParcaAramaMetni] = useState('');
    const [personelAramaMetni, setPersonelAramaMetni] = useState('');

    // Sarf malzeme işlemleri formu (değişmedi)
    const [sarfAdet, setSarfAdet] = useState('1');
    const [sarfHedefLokasyonId, setSarfHedefLokasyonId] = useState('');
    const [sarfNot, setSarfNot] = useState('');

    const [hata, setHata] = useState<string | null>(null);
    const [sonBasarili, setSonBasarili] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    const sifirlaSecim = () => {
        setSeciliCihaz(null);
        setSeciliSarf(null);
        setIslemTipi('');
        setBirimId('');
        setMevcutDurum('');
        setPersonelId('');
        setPersonelAramaMetni('');
        setGeldigiYer('');
        setTeknisyenAdi('');
        setYapilanIslemler([]);
        setGenelNot('');
        setEbysEvrakNo('');
        setEbysCevapNo('');
        setBildirimTarihi('');
        setBaslamaTarihi('');
        setBitisTarihi('');
        setParcalar([]);
        setParcaAramaMetni('');
        setSarfAdet('1');
        setSarfHedefLokasyonId('');
        setSarfNot('');
        setHata(null);
        // URL'de hâlâ ?barkod=X varsa (CihazDetay/Envanter'den "İşlem Yap" ile gelinmişse),
        // aşağıdaki otomatik-seçim efekti `envanter` yeniden yüklendiğinde (örn. başarılı
        // kayıttan sonraki verileriYukle() çağrısı) aynı cihazı sessizce tekrar seçiyordu —
        // kullanıcı "kaydedildi, formu boşalttım" sanırken aslında aynı cihazın formu
        // otomatik yeniden açılıyor ve yanlışlıkla ikinci bir kayıt girme riski oluşuyordu.
        if (searchParams.has('barkod')) {
            setSearchParams((onceki) => {
                const yeni = new URLSearchParams(onceki);
                yeni.delete('barkod');
                return yeni;
            });
        }
    };

    const verileriYukle = () => {
        Promise.all([
            api.get<EnvanterKalemi[]>('/envanter/liste'),
            api.get<UrunKatalog[]>('/katalog/liste'),
            api.get<Personel[]>('/personel/liste?sadeceAktifler=true'),
            api.get<Location[]>('/lokasyon/liste?sadeceAktifler=true'),
        ])
            .then(([envanterData, katalogData, personelData, lokasyonData]) => {
                setEnvanter(envanterData);
                setSarfMalzemeler(katalogData.filter((k) => k.kategori.tip === 'SARF_MALZEME' && k.kategori.aktif !== false));
                setPersoneller(personelData.filter((p) => p.aktif !== false));
                setLokasyonlar(lokasyonData.filter((l) => l.aktif !== false));
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Veriler yüklenemedi.'));
    };

    useEffect(() => {
        verileriYukle();
    }, []);

    const terim = aramaMetni.trim().toLowerCase();
    const cihazSonuclari = useMemo(() => {
        if (!terim) return [];
        return envanter.filter((c) => cihazEslesiyorMu(c, terim)).slice(0, 15);
    }, [envanter, terim]);
    const sarfSonuclari = useMemo(() => {
        if (!terim) return [];
        return sarfMalzemeler.filter((u) => sarfMalzemeEslesiyorMu(u, terim)).slice(0, 15);
    }, [sarfMalzemeler, terim]);

    const parcaTerim = parcaAramaMetni.trim().toLowerCase();
    const parcaSonuclari = useMemo(() => {
        if (!parcaTerim) return [];
        return sarfMalzemeler
            .filter((u) => sarfMalzemeEslesiyorMu(u, parcaTerim) && !parcalar.some((p) => p.urunKatalogId === u.id))
            .slice(0, 8);
    }, [sarfMalzemeler, parcaTerim, parcalar]);

    const pTerim = personelAramaMetni.trim().toLowerCase();
    const filtrelenmisPersoneller = useMemo(() => {
        if (!pTerim) return personeller;
        return personeller.filter(
            (p) =>
                p.ad.toLowerCase().includes(pTerim) ||
                p.soyad.toLowerCase().includes(pTerim) ||
                (p.sicilNo && p.sicilNo.toLowerCase().includes(pTerim))
        );
    }, [personeller, pTerim]);

    const secilenPersonel = personeller.find((p) => String(p.id) === personelId);
    const takiliMi = !!seciliCihaz?.takildigiCihaz;

    const degistir = () => {
        sifirlaSecim();
        setAramaMetni('');
    };

    const cihazSec = (cihaz: EnvanterKalemi) => {
        setSonBasarili(null);
        setHata(null);
        setSeciliCihaz(cihaz);
        setBirimId(cihaz.lokasyon ? String(cihaz.lokasyon.id) : '');
        setMevcutDurum(cihaz.durum);
        setPersonelId(cihaz.zimmetliPersonel ? String(cihaz.zimmetliPersonel.id) : '');
        setGeldigiYer(cihaz.geldigiYer ?? '');
        setTeknisyenAdi(cihaz.teknisyenAdi ?? '');
        // Yapılan İşlemler bu servis ziyaretine özgüdür, önceki ziyaretten devralınmaz —
        // her yeni servis kaydında boş başlar (bkz. cihaz.yapilanIslemlerNotu özet metni,
        // sadece CihazDetay'da geçmişin görüntülenmesi için, buradan geri okunmaz).
        setYapilanIslemler([]);
        setGenelNot(cihaz.genelNot ?? '');
        setEbysEvrakNo(cihaz.ebysEvrakNo ?? '');
        setEbysCevapNo(cihaz.ebysCevapNo ?? '');
        setBildirimTarihi(cihaz.bildirimTarihi ?? '');
        setBaslamaTarihi(cihaz.baslamaTarihi ?? '');
        setBitisTarihi(cihaz.bitisTarihi ?? '');
        setParcalar([]);
    };

    const sarfSec = (urun: UrunKatalog) => {
        setSonBasarili(null);
        setHata(null);
        setSeciliSarf(urun);
        setIslemTipi(SARF_ISLEM_TURLERI[0]);
    };

    // ?barkod=X ile gelindiğinde (CihazDetay/Envanter'deki "İşlem Yap" butonu), arama
    // adımını atlayıp cihazı otomatik seçili açar.
    useEffect(() => {
        const barkod = searchParams.get('barkod');
        if (!barkod || envanter.length === 0 || seciliCihaz || seciliSarf) return;
        const cihaz = envanter.find((c) => c.barkod === barkod);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- ?barkod= query param'ı dıştan gelen bir giriş (CihazDetay/Envanter'den yönlendirme)
        if (cihaz) cihazSec(cihaz);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- sadece envanter yüklendiğinde/parametre değiştiğinde bir kez çalışır
    }, [searchParams, envanter]);

    const parcaEkle = (urun: UrunKatalog) => {
        setParcalar((prev) => [...prev, { urunKatalogId: urun.id, ad: urun.ad, stok: urun.stokAdedi ?? 0, adet: 1 }]);
        setParcaAramaMetni('');
    };

    const parcaAdetGuncelle = (urunKatalogId: number, adet: number) => {
        setParcalar((prev) => prev.map((p) => (p.urunKatalogId === urunKatalogId ? { ...p, adet } : p)));
    };

    const parcaSil = (urunKatalogId: number) => {
        setParcalar((prev) => prev.filter((p) => p.urunKatalogId !== urunKatalogId));
    };

    const handleSubmit = async () => {
        setHata(null);

        if (seciliCihaz) {
            if (!birimId) {
                setHata('Lütfen lokasyon seçin.');
                return;
            }
            if (!mevcutDurum) {
                setHata('Lütfen durum seçin.');
                return;
            }
            if (mevcutDurum === 'KULLANIMDA' && !personelId) {
                setHata('Durum "Zimmetli" seçildiği için lütfen personel seçin.');
                return;
            }
            if (seciliCihaz.durum === 'HURDA' && mevcutDurum === 'KULLANIMDA') {
                setHata('Hurdaya ayrılmış bir cihaz doğrudan zimmetlenemez. Önce durumu "Depoda" yapıp hurdadan geri alın.');
                return;
            }
            for (const p of parcalar) {
                if (!p.adet || p.adet < 1) {
                    setHata(`"${p.ad}" için geçerli bir adet girin (en az 1).`);
                    return;
                }
                if (p.adet > p.stok) {
                    setHata(`"${p.ad}" için yetersiz stok! Mevcut stok: ${p.stok}`);
                    return;
                }
            }

            const request: ServisKaydiRequest = {
                barkod: seciliCihaz.barkod,
                birimId: Number(birimId),
                mevcutDurum,
                ...(mevcutDurum === 'KULLANIMDA' && personelId ? { personelId: Number(personelId) } : {}),
                ...(geldigiYer.trim() ? { geldigiYer: geldigiYer.trim() } : {}),
                ...(teknisyenAdi.trim() ? { teknisyenAdi: teknisyenAdi.trim() } : {}),
                ...(yapilanIslemler.length > 0 ? { yapilanIslemler } : {}),
                ...(genelNot.trim() ? { genelNot: genelNot.trim() } : {}),
                ...(ebysEvrakNo.trim() ? { ebysEvrakNo: ebysEvrakNo.trim() } : {}),
                ...(ebysCevapNo.trim() ? { ebysCevapNo: ebysCevapNo.trim() } : {}),
                ...(bildirimTarihi ? { bildirimTarihi } : {}),
                ...(baslamaTarihi ? { baslamaTarihi } : {}),
                ...(bitisTarihi ? { bitisTarihi } : {}),
                ...(parcalar.length > 0
                    ? { kullanilanParcalar: parcalar.map((p) => ({ urunKatalogId: p.urunKatalogId, adet: p.adet })) }
                    : {}),
            };

            setKaydediliyor(true);
            try {
                await api.post('/hareket/servis-kaydi', request);
                setSonBasarili('Servis kaydı kaydedildi.');
                sifirlaSecim();
                setAramaMetni('');
                triggerEnvanterRefresh();
                verileriYukle();
            } catch (err) {
                setHata(err instanceof ApiError ? err.message : 'Servis kaydı kaydedilemedi.');
            } finally {
                setKaydediliyor(false);
            }
            return;
        }

        if (seciliSarf) {
            if (!islemTipi) return;
            const adetSayi = Number(sarfAdet);
            if (!sarfAdet.trim() || !Number.isInteger(adetSayi) || adetSayi < 1) {
                setHata('Lütfen geçerli bir adet girin (en az 1).');
                return;
            }

            if (islemTipi === 'SARF_MALZEME_GONDERIMI') {
                if (!sarfHedefLokasyonId) {
                    setHata('Lütfen hedef lokasyon seçin.');
                    return;
                }
                const mevcutStok = seciliSarf.stokAdedi ?? 0;
                if (adetSayi > mevcutStok) {
                    setHata(`Yetersiz stok! Mevcut stok: ${mevcutStok}`);
                    return;
                }
                const request: SarfMalzemeGonderRequest = {
                    urunKatalogId: seciliSarf.id,
                    hedefLokasyonId: Number(sarfHedefLokasyonId),
                    adet: adetSayi,
                    ...(sarfNot.trim() ? { aciklama: sarfNot.trim() } : {}),
                };
                setKaydediliyor(true);
                try {
                    await api.post('/hareket/sarf-malzeme-gonder', request);
                    setSonBasarili('Servis kaydı kaydedildi.');
                    sifirlaSecim();
                    setAramaMetni('');
                    verileriYukle();
                } catch (err) {
                    setHata(err instanceof ApiError ? err.message : 'Gönderim kaydedilemedi.');
                } finally {
                    setKaydediliyor(false);
                }
            } else if (islemTipi === 'STOK_GIRISI') {
                const request: StokGirisiRequest = {
                    urunKatalogId: seciliSarf.id,
                    adet: adetSayi,
                    ...(sarfNot.trim() ? { aciklama: sarfNot.trim() } : {}),
                };
                setKaydediliyor(true);
                try {
                    await api.post('/hareket/stok-girisi', request);
                    setSonBasarili('Servis kaydı kaydedildi.');
                    sifirlaSecim();
                    setAramaMetni('');
                    verileriYukle();
                } catch (err) {
                    setHata(err instanceof ApiError ? err.message : 'Stok girişi kaydedilemedi.');
                } finally {
                    setKaydediliyor(false);
                }
            } else if (islemTipi === 'SARF_MALZEME_KULLANIMI') {
                const mevcutStok = seciliSarf.stokAdedi ?? 0;
                if (adetSayi > mevcutStok) {
                    setHata(`Yetersiz stok! Mevcut stok: ${mevcutStok}`);
                    return;
                }
                const request: SarfMalzemeKullanRequest = {
                    urunKatalogId: seciliSarf.id,
                    adet: adetSayi,
                    ...(sarfNot.trim() ? { aciklama: sarfNot.trim() } : {}),
                };
                setKaydediliyor(true);
                try {
                    await api.post('/hareket/sarf-malzeme-kullan', request);
                    setSonBasarili('Servis kaydı kaydedildi.');
                    sifirlaSecim();
                    setAramaMetni('');
                    verileriYukle();
                } catch (err) {
                    setHata(err instanceof ApiError ? err.message : 'Kullanım kaydedilemedi.');
                } finally {
                    setKaydediliyor(false);
                }
            }
        }
    };

    const kaydetDisabled = kaydediliyor
        || (!seciliCihaz && !seciliSarf)
        || (!!seciliCihaz && takiliMi)
        || (!!seciliSarf && !islemTipi);

    const cihazFormu = seciliCihaz && !takiliMi && (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Birim / Alt Birim</label>
                    <LokasyonIkiAsamaliSecici
                        lokasyonlar={lokasyonlar}
                        value={birimId}
                        onChange={setBirimId}
                        fakulteBosEtiket="Fakülte Seçiniz"
                        bolumBosEtiket="Bölüm Seçiniz"
                        selectClassName="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Mevcut Durum</label>
                    <select
                        value={mevcutDurum}
                        onChange={(e) => {
                            const yeni = e.target.value as typeof mevcutDurum;
                            setMevcutDurum(yeni);
                            if (yeni !== 'KULLANIMDA') setPersonelId('');
                        }}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                        <option value="DEPODA">{DURUM_ETIKETLERI.DEPODA}</option>
                        <option value="KULLANIMDA">{DURUM_ETIKETLERI.KULLANIMDA}</option>
                        <option value="BAKIMDA">{DURUM_ETIKETLERI.BAKIMDA}</option>
                        <option value="HURDA">{DURUM_ETIKETLERI.HURDA}</option>
                    </select>
                </div>
            </div>

            {mevcutDurum === 'KULLANIMDA' && (
                <div className="flex flex-col">
                    <div className="flex items-center justify-between mb-1">
                        <label className="text-sm text-gray-600">Zimmet Sahibi</label>
                        {personeller.length > 5 && (
                            <input
                                type="text"
                                placeholder="Personel ara..."
                                value={personelAramaMetni}
                                onChange={(e) => setPersonelAramaMetni(e.target.value)}
                                className="border border-gray-200 rounded px-2 py-0.5 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 w-44"
                            />
                        )}
                    </div>
                    <select
                        value={personelId}
                        onChange={(e) => setPersonelId(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">Personel Seçiniz</option>
                        {filtrelenmisPersoneller.map((p) => (
                            <option key={p.id} value={p.id}>{p.ad} {p.soyad} ({p.sicilNo ?? 'Sicil yok'})</option>
                        ))}
                    </select>
                    {secilenPersonel?.departman && (
                        <p className="text-xs text-gray-500 mt-2">
                            <strong>{secilenPersonel.ad} {secilenPersonel.soyad}</strong>'nin bağlı olduğu bölüm:{' '}
                            <strong>{secilenPersonel.departman.name}</strong>
                        </p>
                    )}
                </div>
            )}

            <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Geldiği Yer</label>
                    <input
                        type="text"
                        placeholder="Örn: Ana Depo"
                        value={geldigiYer}
                        onChange={(e) => setGeldigiYer(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Teknisyen Adı</label>
                    <input
                        type="text"
                        placeholder="Örn: Mehmet Yılmaz"
                        value={teknisyenAdi}
                        onChange={(e) => setTeknisyenAdi(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">Kullanılan Sarf Malzeme / Parça</label>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                        type="text"
                        value={parcaAramaMetni}
                        onChange={(e) => setParcaAramaMetni(e.target.value)}
                        placeholder="Sarf malzeme/parça ara..."
                        className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                {parcaSonuclari.length > 0 && (
                    <div className="mt-2 bg-white border border-gray-200 rounded-lg shadow-sm divide-y divide-gray-100 overflow-hidden">
                        {parcaSonuclari.map((urun) => (
                            <button
                                key={urun.id}
                                type="button"
                                onClick={() => parcaEkle(urun)}
                                className="w-full flex items-center justify-between gap-3 px-3 py-2 hover:bg-gray-50 text-left text-sm"
                            >
                                <span className="text-gray-800">{urun.ad}</span>
                                <span className="text-xs text-purple-600 shrink-0">Stok: {urun.stokAdedi ?? 0}</span>
                            </button>
                        ))}
                    </div>
                )}
                {parcalar.length > 0 && (
                    <div className="mt-3 space-y-2">
                        {parcalar.map((p) => (
                            <div key={p.urunKatalogId} className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                                <span className="flex-1 text-sm text-gray-800">{p.ad}</span>
                                <span className="text-xs text-gray-400">Stok: {p.stok}</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={p.stok}
                                    value={p.adet}
                                    onChange={(e) => parcaAdetGuncelle(p.urunKatalogId, Number(e.target.value))}
                                    className="w-16 border border-gray-300 rounded-lg px-2 py-1 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <button type="button" onClick={() => parcaSil(p.urunKatalogId)} className="text-gray-400 hover:text-red-500">
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">Yapılan İşlemler</label>
                <CokluSecimVeEkleAlani listeAnahtari="YAPILAN_ISLEM" value={yapilanIslemler} onChange={setYapilanIslemler} />
            </div>

            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">Genel Not</label>
                <textarea
                    rows={2}
                    placeholder="Genel not ekleyin (İsteğe bağlı)..."
                    value={genelNot}
                    onChange={(e) => setGenelNot(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                ></textarea>
            </div>

            <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Bildirim Tarihi</label>
                    <input
                        type="date"
                        value={bildirimTarihi}
                        onChange={(e) => setBildirimTarihi(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Başlama Tarihi</label>
                    <input
                        type="date"
                        value={baslamaTarihi}
                        onChange={(e) => setBaslamaTarihi(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Bitiş Tarihi</label>
                    <input
                        type="date"
                        value={bitisTarihi}
                        onChange={(e) => setBitisTarihi(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">EBYS Evrak No</label>
                    <input
                        type="text"
                        placeholder="Örn: E-84291032-2024"
                        value={ebysEvrakNo}
                        onChange={(e) => setEbysEvrakNo(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">EBYS Cevap No</label>
                    <input
                        type="text"
                        placeholder="Örn: E-84291032-2024-C"
                        value={ebysCevapNo}
                        onChange={(e) => setEbysCevapNo(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>
        </div>
    );

    const sarfFormu = seciliSarf && (
        <div className="space-y-6">
            <div className="flex flex-col">
                <label className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">İşlem Türü</label>
                <select
                    value={islemTipi}
                    onChange={(e) => setIslemTipi(e.target.value as IslemTipi)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
                >
                    {SARF_ISLEM_TURLERI.map((tip) => (
                        <option key={tip} value={tip}>{ISLEM_ETIKETLERI[tip]}</option>
                    ))}
                </select>
            </div>

            {islemTipi === 'SARF_MALZEME_GONDERIMI' && (
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Hedef Lokasyon</label>
                    <LokasyonIkiAsamaliSecici
                        lokasyonlar={lokasyonlar}
                        value={sarfHedefLokasyonId}
                        onChange={setSarfHedefLokasyonId}
                        fakulteBosEtiket="Fakülte Seçiniz"
                        bolumBosEtiket="Bölüm Seçiniz"
                        selectClassName="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                </div>
            )}

            {islemTipi === 'STOK_GIRISI' && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 flex items-center gap-3">
                    <PackagePlus size={18} className="text-emerald-600 shrink-0" />
                    <span className="text-sm text-emerald-800">Stoğa adet eklenir.</span>
                </div>
            )}

            {islemTipi === 'SARF_MALZEME_KULLANIMI' && (
                <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 flex items-center gap-3">
                    <PackageMinus size={18} className="text-amber-600 shrink-0" />
                    <span className="text-sm text-amber-800">Stoktan düşülür.</span>
                </div>
            )}

            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">
                    {islemTipi === 'STOK_GIRISI' ? 'Eklenecek Adet' : islemTipi === 'SARF_MALZEME_KULLANIMI' ? 'Kullanılan Adet' : 'Gönderilecek Adet'}
                    {(islemTipi === 'SARF_MALZEME_GONDERIMI' || islemTipi === 'SARF_MALZEME_KULLANIMI') && (
                        <span className="text-gray-400 font-normal"> (mevcut stok: {seciliSarf.stokAdedi ?? 0})</span>
                    )}
                </label>
                <input
                    type="number"
                    min={1}
                    value={sarfAdet}
                    onChange={(e) => setSarfAdet(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>
            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">Açıklama (İsteğe bağlı)</label>
                <input
                    type="text"
                    placeholder="Örn: Sınıf projeksiyon kurulumu için / fatura no"
                    value={sarfNot}
                    onChange={(e) => setSarfNot(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>
        </div>
    );

    return (
        <div className="p-8 h-full overflow-y-auto">
            <div className="pb-12 max-w-2xl mx-auto">

                <div className="flex items-center gap-3 mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-full transition-colors shrink-0"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Servis Kaydı Oluştur</h1>
                    </div>
                </div>

                {sonBasarili && (
                    <div className="mb-6 bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm rounded-lg p-3 flex items-center gap-2">
                        <CheckCircle2 size={18} className="shrink-0" />
                        <span>{sonBasarili}</span>
                    </div>
                )}

                {hata && (
                    <div className="mb-6 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-3 flex items-start gap-2">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <span>{hata}</span>
                    </div>
                )}

                <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 space-y-6">

                    {!seciliCihaz && !seciliSarf && (
                        <div>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input
                                    type="text"
                                    autoFocus
                                    value={aramaMetni}
                                    onChange={(e) => setAramaMetni(e.target.value)}
                                    placeholder="Barkod, seri no, marka, model veya sarf malzeme ara..."
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            {terim && (
                                <div className="mt-3 bg-white border border-gray-200 rounded-xl shadow-sm divide-y divide-gray-100 overflow-hidden max-h-[420px] overflow-y-auto">
                                    {cihazSonuclari.length === 0 && sarfSonuclari.length === 0 ? (
                                        <p className="p-4 text-sm text-gray-400">Kayıt bulunamadı.</p>
                                    ) : (
                                        <>
                                            {cihazSonuclari.map((cihaz) => (
                                                <button
                                                    key={`cihaz-${cihaz.id}`}
                                                    type="button"
                                                    onClick={() => cihazSec(cihaz)}
                                                    className="w-full flex items-center justify-between gap-4 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                                                >
                                                    <div>
                                                        <div className="font-semibold text-gray-900 text-sm">
                                                            {[cihaz.urunKatalog?.marka, cihaz.urunKatalog?.model ?? cihaz.urunKatalog?.ad].filter(Boolean).join(' ')}
                                                        </div>
                                                        <div className="text-xs text-gray-500 mt-0.5">{cihaz.barkod}</div>
                                                    </div>
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${DURUM_RENKLERI[cihaz.durum]}`}>
                                                        {DURUM_ETIKETLERI[cihaz.durum]}
                                                    </span>
                                                </button>
                                            ))}
                                            {sarfSonuclari.map((urun) => (
                                                <button
                                                    key={`sarf-${urun.id}`}
                                                    type="button"
                                                    onClick={() => sarfSec(urun)}
                                                    className="w-full flex items-center justify-between gap-4 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                                                >
                                                    <div>
                                                        <div className="font-semibold text-gray-900 text-sm">{urun.ad}</div>
                                                        <div className="text-xs text-gray-500 mt-0.5">
                                                            Sarf Malzeme · {urun.kategori.name}
                                                            {(urun.marka || urun.model) && ` · ${[urun.marka, urun.model].filter(Boolean).join(' ')}`}
                                                        </div>
                                                    </div>
                                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 shrink-0">
                                                        Stok: {urun.stokAdedi ?? 0}
                                                    </span>
                                                </button>
                                            ))}
                                        </>
                                    )}
                                </div>
                            )}
                            {!terim && (
                                <p className="text-xs text-gray-400 mt-2">Devam etmek için bir cihaz veya sarf malzeme arayın.</p>
                            )}
                        </div>
                    )}

                    {(seciliCihaz || seciliSarf) && (
                        <>
                            <button
                                type="button"
                                onClick={degistir}
                                className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                            >
                                <ArrowLeft size={14} /> Değiştir
                            </button>

                            {seciliCihaz && (
                                <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 flex items-center justify-between gap-3">
                                    <div>
                                        <div className="font-semibold text-gray-900 text-sm">
                                            {[seciliCihaz.urunKatalog?.marka, seciliCihaz.urunKatalog?.model ?? seciliCihaz.urunKatalog?.ad].filter(Boolean).join(' ')}
                                        </div>
                                        <div className="text-xs text-gray-500 mt-0.5">{seciliCihaz.barkod} · {seciliCihaz.lokasyon?.name ?? '-'}</div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${DURUM_RENKLERI[seciliCihaz.durum]}`}>
                                        {DURUM_ETIKETLERI[seciliCihaz.durum]}
                                    </span>
                                </div>
                            )}
                            {seciliCihaz?.durum === 'HURDA' && (
                                <div className="bg-red-50 border border-red-100 rounded-lg p-3 flex items-start gap-2 text-sm text-red-700">
                                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                                    <span>
                                        Bu cihaz hurdaya ayrılmış. Doğrudan zimmetlenemez — önce "Mevcut Durum"u "Depoda" yaparak
                                        hurdadan geri alın, sonra zimmetleyin.
                                    </span>
                                </div>
                            )}
                            {seciliSarf && (
                                <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 flex items-center gap-3">
                                    <PackageOpen size={20} className="text-purple-500 shrink-0" />
                                    <div>
                                        <div className="font-semibold text-purple-900 text-sm">{seciliSarf.ad}</div>
                                        {(seciliSarf.marka || seciliSarf.model) && (
                                            <div className="text-xs text-purple-600">{[seciliSarf.marka, seciliSarf.model].filter(Boolean).join(' ')}</div>
                                        )}
                                        <div className="text-xs text-purple-600">Mevcut stok: {seciliSarf.stokAdedi ?? 0} adet</div>
                                    </div>
                                </div>
                            )}

                            {takiliMi && (
                                <div className="bg-amber-50 border border-amber-100 text-amber-800 text-sm rounded-lg p-3 flex items-start gap-2">
                                    <Link2 size={18} className="shrink-0 mt-0.5" />
                                    <span>
                                        Bu bileşen şu an <strong>{seciliCihaz?.takildigiCihaz?.barkod}</strong> içine takılı olduğu için
                                        üzerinde servis kaydı oluşturulamıyor. Önce o cihazın kendi sayfasından "Bağlantıyı Kaldır" ile çıkarın.
                                    </span>
                                </div>
                            )}

                            {cihazFormu}
                            {sarfFormu}

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => navigate(-1)}
                                    className="flex-1 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                                >
                                    İptal
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={kaydetDisabled}
                                    className="flex-1 bg-brand-dark hover:bg-slate-800 disabled:opacity-60 text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                                >
                                    {kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}
                                </button>
                            </div>
                        </>
                    )}

                </div>

            </div>
        </div>
    );
}
