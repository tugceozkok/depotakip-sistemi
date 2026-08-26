import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, AlertCircle, CheckCircle2, Search, Link2 } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useRefresh } from '../context/RefreshContext';
import LokasyonIkiAsamaliSecici from '../components/LokasyonIkiAsamaliSecici';
import ModelVeTeknikOzellikFormu from '../components/ModelVeTeknikOzellikFormu';
import SecimVeEkleAlani from '../components/SecimVeEkleAlani';
import { bosModelForm, type ModelTemelForm, type OzellikSatiri } from '../utils/modelForm';
import { KATEGORI_TIPI_ETIKETLERI } from '../utils/kategoriTipEtiketleri';
import { buildTwoLevelTree, flattenTwoLevelTree, DROPDOWN_ALT_KATEGORI_ONEKI } from '../utils/hierarchyTree';
import type {
    Category, CihazGuncelleRequest, EnvanterKalemi, KategoriTipi, Location, UrunKatalog, UrunKatalogRequest, YeniCihazRequest,
} from '../types';

// "Bileşenler" kök kategorisinin path'i — sadece bu ağaçtaki cihazlar
// barkodlu/seri nolu bileşen olarak bağlanabilir seçeneklerde önerilir.
const BILESEN_KOK_PATH = 'bilesenler';

interface BilesenSatiri {
    ad: string;
    seriNo: string;
}

const bosForm = {
    barkod: '',
    seriNo: '',
    tasinirKayitNo: '',
    lokasyonId: '',
};

export default function CihazEkle() {
    const { barkod } = useParams<{ barkod: string }>();
    const navigate = useNavigate();
    const { triggerEnvanterRefresh } = useRefresh();
    const duzenlemeModu = !!barkod;

    const [duzenlenecek, setDuzenlenecek] = useState<EnvanterKalemi | null>(null);
    const [sayfaYukleniyor, setSayfaYukleniyor] = useState(duzenlemeModu);

    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    const [kataloglar, setKataloglar] = useState<UrunKatalog[]>([]);
    const [lokasyonlar, setLokasyonlar] = useState<Location[]>([]);

    // Adım 1a: Tür (3 davranış tipinden biri) — Adım 1b'deki kategori listesini filtreler
    const [tur, setTur] = useState<KategoriTipi | ''>('');
    // Adım 1b: Tür'e ait spesifik kategori — formun geri kalanının tamamı buna göre dallanır
    const [kategoriId, setKategoriId] = useState('');

    // İzlenebilir Cihaz / Bileşen dalı: yeni model mi oluşturuluyor, var olanından mı seçiliyor
    const [modelKaynagi, setModelKaynagi] = useState<'yeni' | 'var-olan'>('yeni');
    const [urunKatalogId, setUrunKatalogId] = useState('');
    const [modelForm, setModelForm] = useState<ModelTemelForm>(bosModelForm);
    const [modelOzellikler, setModelOzellikler] = useState<OzellikSatiri[]>([]);

    // Opsiyonel — lokasyon bazlı ayrı stok tutulmaz, sadece "ilk nereye girdi" notu
    const [sarfBaslangicLokasyonId, setSarfBaslangicLokasyonId] = useState('');

    const [form, setForm] = useState(bosForm);
    const [kondisyon, setKondisyon] = useState('Sıfır Alınmış');
    const [bilesenler, setBilesenler] = useState<BilesenSatiri[]>([]);

    // Barkodu/seri no'su olduğu için kendi başına bir cihaz kaydı olan bağlı bileşenler
    const [envanterListesi, setEnvanterListesi] = useState<EnvanterKalemi[]>([]);
    const [bagliBilesenler, setBagliBilesenler] = useState<EnvanterKalemi[]>([]);
    const [bilesenAramaMetni, setBilesenAramaMetni] = useState('');

    const [hata, setHata] = useState<string | null>(null);
    const [sonBasarili, setSonBasarili] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    const formuSifirla = () => {
        setTur('');
        setKategoriId('');
        setModelKaynagi('yeni');
        setUrunKatalogId('');
        setModelForm(bosModelForm);
        setModelOzellikler([]);
        setSarfBaslangicLokasyonId('');
        setForm(bosForm);
        setKondisyon('Sıfır Alınmış');
        setBilesenler([]);
        setBagliBilesenler([]);
        setBilesenAramaMetni('');
        setHata(null);
    };

    const verileriYukle = (guncelDuzenlenecek: EnvanterKalemi | null) => {
        Promise.all([
            api.get<Category[]>('/kategori/liste?sadeceAktifler=true'),
            api.get<UrunKatalog[]>('/katalog/liste'),
            api.get<Location[]>('/lokasyon/liste?sadeceAktifler=true'),
            api.get<EnvanterKalemi[]>('/envanter/liste'),
        ])
            .then(([kategoriData, katalogData, lokasyonData, envanterData]) => {
                setKategoriler(kategoriData.filter((k) => k.aktif !== false));
                setKataloglar(katalogData.filter((k) => k.kategori.aktif !== false));
                setLokasyonlar(lokasyonData.filter((l) => l.aktif !== false));
                setEnvanterListesi(envanterData);

                if (!guncelDuzenlenecek) {
                    const depo = lokasyonData.find((l) => l.name === 'Depo' && l.aktif !== false);
                    if (depo) {
                        setForm((f) => (f.lokasyonId ? f : { ...f, lokasyonId: String(depo.id) }));
                        setSarfBaslangicLokasyonId((v) => v || String(depo.id));
                    }
                }
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Veriler yüklenemedi.'));
    };

    useEffect(() => {
        if (!barkod) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca (yeni kayıt modu) formu sıfırlar
            formuSifirla();
            verileriYukle(null);
            return;
        }

        setSayfaYukleniyor(true);
        api.get<EnvanterKalemi>(`/envanter/detay/${barkod}`)
            .then((cihaz) => {
                setDuzenlenecek(cihaz);
                setTur(cihaz.urunKatalog.kategori.tip ?? 'IZLENEBILIR_CIHAZ');
                setKategoriId(String(cihaz.urunKatalog.kategori.id));
                setModelKaynagi('var-olan');
                setUrunKatalogId(String(cihaz.urunKatalog.id));
                setModelForm(bosModelForm);
                setModelOzellikler([]);
                setForm({
                    barkod: cihaz.barkod,
                    seriNo: cihaz.seriNo ?? '',
                    tasinirKayitNo: cihaz.tasinirKayitNo ?? '',
                    lokasyonId: '',
                });
                setKondisyon(cihaz.kondisyon ?? 'Sıfır Alınmış');
                setBilesenler(
                    Object.entries(cihaz.bilesenSeriNolari ?? {}).map(([ad, seriNo]) => ({
                        ad,
                        seriNo: String(seriNo),
                    })),
                );
                api.get<EnvanterKalemi[]>(`/envanter/bilesenler/${cihaz.barkod}`)
                    .then(setBagliBilesenler)
                    .catch(() => setBagliBilesenler([]));
                verileriYukle(cihaz);
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Cihaz bilgileri yüklenemedi.'))
            .finally(() => setSayfaYukleniyor(false));
    }, [barkod]);

    // Düzenleme modunda mevcut cihaz Sarf Malzeme türüne çevrilemez (barkodlu envanter kaydı zaten var)
    const turSecenekleri: KategoriTipi[] = duzenlemeModu
        ? ['IZLENEBILIR_CIHAZ', 'BILESEN']
        : ['IZLENEBILIR_CIHAZ', 'BILESEN', 'SARF_MALZEME'];

    // Adım 1b: seçilen türe ait kategoriler (kategori.tip boşsa İzlenebilir Cihaz varsayılır)
    const kategoriSecenekleri = useMemo(
        () => kategoriler.filter((k) => (k.tip ?? 'IZLENEBILIR_CIHAZ') === tur),
        [kategoriler, tur],
    );

    const seciliKategori = kategoriler.find((k) => String(k.id) === kategoriId);
    const sarfMalzemeMi = tur === 'SARF_MALZEME';
    // Bileşenler (RAM/SSD/Ekran Kartı vb.) barkodsuz/TKN'siz fiziksel parçalardır —
    // bu iki alan onlar için gösterilmez, backend otomatik barkod üretir.
    const bilesenMi = tur === 'BILESEN';

    // handleSubmit'teki zorunlu alan kontrolüyle birebir aynı mantık — Kaydet butonunu
    // eksik alan varken proaktif olarak pasif tutar, kullanıcı boşuna tıklayıp hata
    // mesajı görmek zorunda kalmaz.
    const zorunluAlanlarEksik = !tur || !kategoriId || (
        sarfMalzemeMi
            ? !modelForm.ad.trim()
            : !form.seriNo.trim()
                || (!bilesenMi && (!form.barkod.trim() || !form.tasinirKayitNo.trim()))
                || (modelKaynagi === 'var-olan' && !urunKatalogId)
                || (modelKaynagi === 'yeni' && !modelForm.ad.trim())
                || (!duzenlemeModu && !form.lokasyonId)
    );

    const turDegisti = (yeniTur: KategoriTipi | '') => {
        setTur(yeniTur);
        setKategoriId('');
        setUrunKatalogId('');
    };

    const kategoriDegisti = (yeniKategoriId: string) => {
        setKategoriId(yeniKategoriId);
        setUrunKatalogId('');
    };

    const filtrelenmisKataloglar = useMemo(
        () => kataloglar.filter((k) => String(k.kategori.id) === kategoriId),
        [kataloglar, kategoriId],
    );

    // "Bileşenler" kategori ağacındaki, henüz başka bir yere eklenmemiş ve
    // düzenlenen cihazın kendisi olmayan cihazlar arasında arama yapar.
    const bilesenAramaSonuclari = useMemo(() => {
        const terim = bilesenAramaMetni.trim().toLowerCase();
        if (!terim) return [];
        return envanterListesi.filter((c) => {
            if (duzenlenecek && c.id === duzenlenecek.id) return false;
            if (bagliBilesenler.some((b) => b.id === c.id)) return false;
            const kategoriPath = c.urunKatalog?.kategori?.path;
            if (!kategoriPath || (kategoriPath !== BILESEN_KOK_PATH && !kategoriPath.startsWith(`${BILESEN_KOK_PATH}.`))) return false;
            const alanlar = [c.barkod, c.seriNo, c.urunKatalog?.ad, c.urunKatalog?.marka, c.urunKatalog?.model];
            return alanlar.some((a) => a?.toLowerCase().includes(terim));
        }).slice(0, 8);
    }, [envanterListesi, bilesenAramaMetni, bagliBilesenler, duzenlenecek]);

    const bilesenBagla = (c: EnvanterKalemi) => {
        setBagliBilesenler((b) => [...b, c]);
        setBilesenAramaMetni('');
    };
    const bilesenCikar = (id: number) => setBagliBilesenler((b) => b.filter((x) => x.id !== id));

    const bilesenEkle = () => setBilesenler((b) => [...b, { ad: '', seriNo: '' }]);
    const bilesenSil = (index: number) => setBilesenler((b) => b.filter((_, i) => i !== index));
    const bilesenGuncelle = (index: number, alan: keyof BilesenSatiri, deger: string) =>
        setBilesenler((b) => b.map((satir, i) => (i === index ? { ...satir, [alan]: deger } : satir)));

    const handleSubmit = async () => {
        setHata(null);
        setSonBasarili(null);

        if (!tur) {
            setHata('Lütfen önce tür seçin.');
            return;
        }
        if (!kategoriId) {
            setHata('Lütfen bir kategori seçin.');
            return;
        }

        if (sarfMalzemeMi) {
            // ---- Sarf Malzeme: barkod/lokasyon yok, sadece ürün + stok ----
            if (!modelForm.ad.trim()) {
                setHata('Lütfen önce kategori seçin.');
                return;
            }

            const stokAdediSayi = Number(modelForm.stokAdedi);
            if (modelForm.stokAdedi.trim() && (!Number.isInteger(stokAdediSayi) || stokAdediSayi < 0)) {
                setHata('Stok adedi 0 veya daha büyük bir tam sayı olmalı.');
                return;
            }
            const sarfMarkaModelDolu = modelForm.marka.trim() && modelForm.model.trim();
            const cakisanSarfUrunu = kataloglar.find((k) => {
                if (k.kategori.id !== Number(kategoriId)) return false;
                if (k.ad.trim().toLowerCase() === modelForm.ad.trim().toLowerCase()) return true;
                if (sarfMarkaModelDolu && k.marka && k.model) {
                    return k.marka.trim().toLowerCase() === modelForm.marka.trim().toLowerCase()
                        && k.model.trim().toLowerCase() === modelForm.model.trim().toLowerCase();
                }
                return false;
            });
            if (cakisanSarfUrunu) {
                setHata(`Bu ürün bu kategoride zaten kayıtlı: "${cakisanSarfUrunu.ad}". Stoğun bölünmemesi için Sarf Malzemeler sayfasından mevcut ürüne stok girişi yapın.`);
                return;
            }

            setKaydediliyor(true);
            try {
                const sarfTeknikOzellikler = modelOzellikler.reduce<Record<string, string>>((acc, satir) => {
                    if (satir.anahtar.trim() && satir.deger.trim()) acc[satir.anahtar.trim()] = satir.deger.trim();
                    return acc;
                }, {});
                const request: UrunKatalogRequest = {
                    ad: modelForm.ad.trim(),
                    kategoriId: Number(kategoriId),
                    ...(modelForm.marka.trim() ? { marka: modelForm.marka.trim() } : {}),
                    ...(modelForm.model.trim() ? { model: modelForm.model.trim() } : {}),
                    ...(Object.keys(sarfTeknikOzellikler).length > 0 ? { teknikOzellikler: sarfTeknikOzellikler } : {}),
                    stokAdedi: modelForm.stokAdedi.trim() ? Number(modelForm.stokAdedi) : 0,
                    ...(sarfBaslangicLokasyonId ? { baslangicLokasyonId: Number(sarfBaslangicLokasyonId) } : {}),
                };
                await api.post('/katalog/ekle', request);
                setSonBasarili('Ürün eklendi.');
                formuSifirla();
                verileriYukle(null);
            } catch (err) {
                setHata(err instanceof ApiError ? err.message : 'Ürün kaydedilemedi.');
            } finally {
                setKaydediliyor(false);
            }
            return;
        }

        // ---- İzlenebilir Cihaz / Bileşen: barkodlu envanter kaydı ----
        // Bileşenlerde Barkod/TKN alanları hiç gösterilmediği için zorunlu değil (backend üretir).
        // Hata mesajı, hangi alanların GERÇEKTEN boş olduğunu tek tek kontrol edip listeler —
        // sabit bir "olası zorunlu alanlar" listesi göstermek, dolu bir alanı da eksikmiş gibi
        // göstererek kullanıcıyı yanlış yere yönlendiriyordu.
        const eksikAlanlar: string[] = [];
        if (!form.seriNo.trim()) eksikAlanlar.push('Seri No');
        if (!bilesenMi) {
            if (!form.barkod.trim()) eksikAlanlar.push('Barkod');
            if (!form.tasinirKayitNo.trim()) eksikAlanlar.push('Taşınır Kayıt No');
        }
        if (modelKaynagi === 'var-olan' && !urunKatalogId) eksikAlanlar.push('Ürün (Model)');
        if (modelKaynagi === 'yeni' && !modelForm.ad.trim()) eksikAlanlar.push('Ürün Adı');
        if (!duzenlemeModu && !form.lokasyonId) eksikAlanlar.push('Lokasyon');

        if (eksikAlanlar.length > 0) {
            setHata(`Lütfen zorunlu alanları doldurun (${eksikAlanlar.join(', ')}).`);
            return;
        }

        // Barkod/Seri No/Taşınır Kayıt No'nun envanterde zaten kullanılıp kullanılmadığını
        // göndermeden önce kontrol ederiz — aksi halde kullanıcı formu doldurup gönderdikten
        // sonra ancak backend'in genel hata mesajıyla karşılaşıyordu.
        const digerCihazlar = envanterListesi.filter((c) => !duzenlenecek || c.id !== duzenlenecek.id);
        const seriNoCakisan = digerCihazlar.find((c) => c.seriNo?.trim().toLowerCase() === form.seriNo.trim().toLowerCase());
        if (seriNoCakisan) {
            setHata(`Bu seri numarası zaten kayıtlı: ${seriNoCakisan.barkod}.`);
            return;
        }
        if (!bilesenMi) {
            const barkodCakisan = digerCihazlar.find((c) => c.barkod.trim().toLowerCase() === form.barkod.trim().toLowerCase());
            if (barkodCakisan) {
                setHata(`Bu barkod zaten kayıtlı: ${barkodCakisan.barkod}.`);
                return;
            }
            const tknCakisan = digerCihazlar.find((c) => c.tasinirKayitNo?.trim().toLowerCase() === form.tasinirKayitNo.trim().toLowerCase());
            if (tknCakisan) {
                setHata(`Bu taşınır kayıt no zaten kayıtlı: ${tknCakisan.barkod}.`);
                return;
            }
        }

        if (modelKaynagi === 'yeni') {
            const markaModelDolu = modelForm.marka.trim() && modelForm.model.trim();
            const cakisanUrun = kataloglar.find((k) => {
                if (k.kategori.id !== Number(kategoriId)) return false;
                if (k.ad.trim().toLowerCase() === modelForm.ad.trim().toLowerCase()) return true;
                if (markaModelDolu && k.marka && k.model) {
                    return k.marka.trim().toLowerCase() === modelForm.marka.trim().toLowerCase()
                        && k.model.trim().toLowerCase() === modelForm.model.trim().toLowerCase();
                }
                return false;
            });
            if (cakisanUrun) {
                setHata(`Bu ürün bu kategoride zaten kayıtlı: "${cakisanUrun.ad}"${(cakisanUrun.marka || cakisanUrun.model) ? ` (${[cakisanUrun.marka, cakisanUrun.model].filter(Boolean).join(' ')})` : ''}. Stoğun/envanterin bölünmemesi için "Var Olan Modelden Ekle" sekmesinden mevcut modeli seçin.`);
                return;
            }
        }

        const bilesenSeriNolari = bilesenler.reduce<Record<string, string>>((acc, satir) => {
            if (satir.ad.trim() && satir.seriNo.trim()) acc[satir.ad.trim()] = satir.seriNo.trim();
            return acc;
        }, {});
        const bilesenCihazIdleri = bagliBilesenler.map((b) => b.id);

        setKaydediliyor(true);
        try {
            let hedefUrunKatalogId: number;
            if (modelKaynagi === 'yeni') {
                const modelTeknikOzellikler = modelOzellikler.reduce<Record<string, string>>((acc, satir) => {
                    if (satir.anahtar.trim() && satir.deger.trim()) acc[satir.anahtar.trim()] = satir.deger.trim();
                    return acc;
                }, {});
                const katalogRequest: UrunKatalogRequest = {
                    ad: modelForm.ad.trim(),
                    kategoriId: Number(kategoriId),
                    ...(modelForm.marka.trim() ? { marka: modelForm.marka.trim() } : {}),
                    ...(modelForm.model.trim() ? { model: modelForm.model.trim() } : {}),
                    ...(Object.keys(modelTeknikOzellikler).length > 0 ? { teknikOzellikler: modelTeknikOzellikler } : {}),
                };
                const yeniUrun = await api.post<UrunKatalog>('/katalog/ekle', katalogRequest);
                hedefUrunKatalogId = yeniUrun.id;
            } else {
                hedefUrunKatalogId = Number(urunKatalogId);
            }

            let kaydedilenCihaz: EnvanterKalemi;
            if (duzenlenecek) {
                const request: CihazGuncelleRequest = {
                    barkod: form.barkod.trim(),
                    seriNo: form.seriNo.trim(),
                    tasinirKayitNo: form.tasinirKayitNo.trim(),
                    urunKatalogId: hedefUrunKatalogId,
                    ...(Object.keys(bilesenSeriNolari).length > 0 ? { bilesenSeriNolari } : {}),
                    bilesenCihazIdleri,
                    kondisyon,
                };
                kaydedilenCihaz = await api.put<EnvanterKalemi>(`/envanter/${duzenlenecek.id}`, request);
                triggerEnvanterRefresh();
                navigate(`/envanter/${kaydedilenCihaz.barkod}`);
            } else {
                const request: YeniCihazRequest = {
                    barkod: form.barkod.trim(),
                    seriNo: form.seriNo.trim(),
                    tasinirKayitNo: form.tasinirKayitNo.trim(),
                    urunKatalogId: hedefUrunKatalogId,
                    lokasyonId: Number(form.lokasyonId),
                    ...(Object.keys(bilesenSeriNolari).length > 0 ? { bilesenSeriNolari } : {}),
                    bilesenCihazIdleri,
                    kondisyon,
                };
                kaydedilenCihaz = await api.post<EnvanterKalemi>('/envanter/ekle', request);
                triggerEnvanterRefresh();
                setSonBasarili(`${kaydedilenCihaz.barkod} kaydedildi.`);
                formuSifirla();
                verileriYukle(null);
            }
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Cihaz kaydedilemedi.');
        } finally {
            setKaydediliyor(false);
        }
    };

    const toggleBtnClass = (secili: boolean) =>
        `flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
            secili ? 'bg-brand-dark text-white border-brand-dark' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
        }`;

    if (sayfaYukleniyor) {
        return <div className="p-8 text-gray-400 text-sm">Yükleniyor...</div>;
    }

    return (
        <div className="p-8 h-full overflow-y-auto">
            <div className="max-w-6xl mx-auto pb-12">

                <div className="flex items-center gap-3 mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-full transition-colors shrink-0"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{duzenlemeModu ? 'Demirbaşı Düzenle' : 'Yeni Demirbaş / Ürün Ekle'}</h1>
                        <p className="text-gray-500 mt-1 text-sm">
                            {duzenlemeModu ? `${form.barkod} numaralı kaydın bilgilerini güncelleyin.` : 'Sıfırdan yeni bir demirbaş, bileşen veya sarf malzeme kaydı oluşturun.'}
                        </p>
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

                <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
                    <div className="grid grid-cols-2 gap-x-10 gap-y-8">

                        {/* SOL SÜTUN: Tür / Kategori / Model / Sarf Malzeme özel alanları */}
                        <div className="space-y-8">
                            {/* 1. TÜR */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">1. Tür</h3>
                                <div className="flex flex-col">
                                    <label className="text-sm text-gray-600 mb-1">Bu kayıt hangi türde?</label>
                                    <select
                                        value={tur}
                                        onChange={(e) => turDegisti(e.target.value as KategoriTipi | '')}
                                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                    >
                                        <option value="">— Önce tür seçin —</option>
                                        {turSecenekleri.map((t) => (
                                            <option key={t} value={t}>{KATEGORI_TIPI_ETIKETLERI[t]}</option>
                                        ))}
                                    </select>
                                    {!tur && (
                                        <p className="text-xs text-gray-400 mt-1">Devam etmek için önce bir tür seçin.</p>
                                    )}
                                </div>
                            </div>

                            {/* 2. KATEGORİ */}
                            {tur && (
                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">2. Kategori</h3>
                                    <div className="flex flex-col">
                                        <label className="text-sm text-gray-600 mb-1">Spesifik donanım / ürün kategorisi</label>
                                        <select
                                            value={kategoriId}
                                            onChange={(e) => kategoriDegisti(e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                        >
                                            <option value="">— Kategori seçin —</option>
                                            {flattenTwoLevelTree(buildTwoLevelTree(kategoriSecenekleri)).map(({ item: k, depth }) => (
                                                <option key={k.id} value={k.id}>
                                                    {depth === 1 ? `${DROPDOWN_ALT_KATEGORI_ONEKI}${k.name}` : k.name}
                                                </option>
                                            ))}
                                        </select>
                                        {kategoriSecenekleri.length === 0 && (
                                            <p className="text-xs text-gray-400 mt-1">Bu türde henüz kategori yok — önce Kategoriler sayfasından ekleyin.</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {kategoriId && sarfMalzemeMi && (
                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">3. Sarf Malzeme</h3>

                                    <ModelVeTeknikOzellikFormu
                                        form={modelForm}
                                        setForm={setModelForm}
                                        ozellikler={modelOzellikler}
                                        setOzellikler={setModelOzellikler}
                                        seciliKategori={seciliKategori}
                                    />
                                    <div className="flex flex-col">
                                        <label className="text-sm text-gray-600 mb-1">Başlangıç Lokasyonu (İsteğe bağlı)</label>
                                        <LokasyonIkiAsamaliSecici
                                            lokasyonlar={lokasyonlar}
                                            value={sarfBaslangicLokasyonId}
                                            onChange={setSarfBaslangicLokasyonId}
                                            fakulteBosEtiket="Belirtilmedi"
                                            bolumBosEtiket="Belirtilmedi"
                                            zorunluBolum={false}
                                            selectClassName="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                        />
                                    </div>
                                </div>
                            )}

                            {kategoriId && !sarfMalzemeMi && (
                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">3. Ürün Modeli</h3>

                                    <div className="flex gap-2">
                                        <button type="button" onClick={() => setModelKaynagi('yeni')} className={toggleBtnClass(modelKaynagi === 'yeni')}>
                                            Yeni Model Oluştur
                                        </button>
                                        <button type="button" onClick={() => setModelKaynagi('var-olan')} className={toggleBtnClass(modelKaynagi === 'var-olan')}>
                                            Var Olan Modelden Ekle
                                        </button>
                                    </div>

                                    {modelKaynagi === 'yeni' ? (
                                        <ModelVeTeknikOzellikFormu
                                            form={modelForm}
                                            setForm={setModelForm}
                                            ozellikler={modelOzellikler}
                                            setOzellikler={setModelOzellikler}
                                            seciliKategori={seciliKategori}
                                        />
                                    ) : (
                                        <div className="flex flex-col">
                                            <label className="text-sm text-gray-600 mb-1">Ürün Kataloğu / Model Seçin</label>
                                            <select
                                                value={urunKatalogId}
                                                onChange={(e) => setUrunKatalogId(e.target.value)}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                            >
                                                <option value="">Model Seçiniz</option>
                                                {filtrelenmisKataloglar.map((k) => (
                                                    <option key={k.id} value={k.id}>{[k.marka, k.model ?? k.ad].filter(Boolean).join(' - ')}</option>
                                                ))}
                                            </select>
                                            {filtrelenmisKataloglar.length === 0 && (
                                                <p className="text-xs text-gray-400 mt-1">Bu kategoride henüz kayıtlı ürün kataloğu yok.</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* SAĞ SÜTUN: Temel bilgiler / lokasyon / bileşenler */}
                        <div className="space-y-8">
                            {kategoriId && !sarfMalzemeMi && (
                                <>
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">4. Temel Bilgiler</h3>
                                        {!bilesenMi && (
                                            <div className="flex flex-col">
                                                <label className="text-sm text-gray-600 mb-1">Barkod No</label>
                                                <input
                                                    type="text"
                                                    placeholder="Örn: BAR-98238"
                                                    value={form.barkod}
                                                    onChange={(e) => setForm((f) => ({ ...f, barkod: e.target.value }))}
                                                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>
                                        )}
                                        <div className="flex flex-col">
                                            <label className="text-sm text-gray-600 mb-1">Seri Numarası</label>
                                            <input
                                                type="text"
                                                placeholder="Örn: C02FX91XQ05D"
                                                value={form.seriNo}
                                                onChange={(e) => setForm((f) => ({ ...f, seriNo: e.target.value }))}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        {!bilesenMi && (
                                            <div className="flex flex-col">
                                                <label className="text-sm text-gray-600 mb-1">Taşınır Kayıt No</label>
                                                <input
                                                    type="text"
                                                    placeholder="Örn: T-2024-008"
                                                    value={form.tasinirKayitNo}
                                                    onChange={(e) => setForm((f) => ({ ...f, tasinirKayitNo: e.target.value }))}
                                                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>
                                        )}
                                        <div className="flex flex-col">
                                            <label className="text-sm text-gray-600 mb-1">Cihaz Niteliği</label>
                                            <SecimVeEkleAlani
                                                listeAnahtari="DURUM"
                                                value={kondisyon}
                                                onChange={setKondisyon}
                                            />
                                        </div>
                                    </div>

                                    {duzenlemeModu ? (
                                        <div className="bg-gray-50 border border-gray-100 rounded-lg p-3">
                                            <p className="text-xs text-gray-500">
                                                Lokasyon ve zimmet değişiklikleri için İşlemler menüsünü kullanın.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">5. Başlangıç Lokasyonu</h3>
                                            <LokasyonIkiAsamaliSecici
                                                lokasyonlar={lokasyonlar}
                                                value={form.lokasyonId}
                                                onChange={(v) => setForm((f) => ({ ...f, lokasyonId: v }))}
                                                fakulteBosEtiket="Fakülte Seçiniz"
                                                bolumBosEtiket="Bölüm Seçiniz"
                                                selectClassName="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                            />
                                            {lokasyonlar.length === 0 && (
                                                <p className="text-xs text-gray-400 mt-1">Henüz kayıtlı lokasyon yok.</p>
                                            )}
                                        </div>
                                    )}

                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">6. Donanım Bileşenleri (İsteğe bağlı)</h3>

                                        <div className="space-y-2">
                                            <label className="text-sm text-gray-600 flex items-center gap-1.5">
                                                <Link2 size={14} className="text-gray-400" /> Barkodlu / Kayıtlı Bileşen Bağla
                                            </label>
                                            <p className="text-xs text-gray-400">
                                                Kendi barkodu/seri no'su olan (RAM, SSD vb.) bir bileşen ara ve bu cihaza bağla — kendi Hareket Geçmişi ve detay sayfası olur.
                                            </p>

                                            {bagliBilesenler.length > 0 && (
                                                <ul className="space-y-1.5">
                                                    {bagliBilesenler.map((c) => (
                                                        <li key={c.id} className="flex items-center justify-between gap-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                                                            <div className="text-sm">
                                                                <span className="font-semibold text-blue-900">
                                                                    {[c.urunKatalog?.marka, c.urunKatalog?.model ?? c.urunKatalog?.ad].filter(Boolean).join(' ')}
                                                                </span>
                                                                <span className="text-xs text-blue-600 ml-2">{c.barkod}</span>
                                                            </div>
                                                            <button onClick={() => bilesenCikar(c.id)} className="p-1 text-blue-400 hover:text-red-600 transition-colors" title="Bağlantıyı kaldır">
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}

                                            <div className="relative">
                                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                                <input
                                                    type="text"
                                                    value={bilesenAramaMetni}
                                                    onChange={(e) => setBilesenAramaMetni(e.target.value)}
                                                    placeholder="Barkod, seri no, marka veya model yazın..."
                                                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                {bilesenAramaMetni.trim() && (
                                                    <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-56 overflow-y-auto">
                                                        {bilesenAramaSonuclari.length === 0 ? (
                                                            <p className="px-3 py-2 text-xs text-gray-400">
                                                                "Bileşenler" kategorisinde eşleşen, henüz bağlanmamış bir cihaz bulunamadı.
                                                            </p>
                                                        ) : (
                                                            bilesenAramaSonuclari.map((c) => (
                                                                <button
                                                                    key={c.id}
                                                                    type="button"
                                                                    onClick={() => bilesenBagla(c)}
                                                                    className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 text-sm"
                                                                >
                                                                    <div className="font-medium text-gray-900">
                                                                        {[c.urunKatalog?.marka, c.urunKatalog?.model ?? c.urunKatalog?.ad].filter(Boolean).join(' ')}
                                                                    </div>
                                                                    <div className="text-xs text-gray-500">
                                                                        {c.barkod} {c.seriNo ? `· SN: ${c.seriNo}` : ''}
                                                                        {c.takildigiCihaz && <span className="text-amber-600"> · şu an {c.takildigiCihaz.barkod} içinde, buraya taşınacak</span>}
                                                                    </div>
                                                                </button>
                                                            ))
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-end border-b pb-2 pt-2">
                                            <label className="text-sm text-gray-600">Diğer Bileşenler (barkodsuz, serbest not)</label>
                                            <button onClick={bilesenEkle} className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                                                <Plus size={14} /> Bileşen Ekle
                                            </button>
                                        </div>

                                        {bilesenler.map((satir, index) => (
                                            <div key={index} className="flex gap-2 items-start bg-gray-50 p-3 rounded-lg border border-gray-100">
                                                <div className="flex-1 flex flex-col gap-2">
                                                    <input
                                                        type="text"
                                                        placeholder="Bileşen türü (Örn: RAM Seri No)"
                                                        value={satir.ad}
                                                        onChange={(e) => bilesenGuncelle(index, 'ad', e.target.value)}
                                                        className="w-full border border-gray-300 rounded text-sm px-3 py-1.5 focus:outline-none focus:border-blue-500"
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Seri numarası / model"
                                                        value={satir.seriNo}
                                                        onChange={(e) => bilesenGuncelle(index, 'seriNo', e.target.value)}
                                                        className="w-full border border-gray-300 rounded text-sm px-3 py-1.5 focus:outline-none focus:border-blue-500"
                                                    />
                                                </div>
                                                <button onClick={() => bilesenSil(index)} className="p-2 text-gray-400 hover:text-red-600 transition-colors">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3 pt-8 mt-2 border-t border-gray-100">
                        <button onClick={() => navigate(-1)} className="flex-1 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                            İptal
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={kaydediliyor || zorunluAlanlarEksik}
                            className="flex-1 bg-brand-dark hover:bg-slate-800 disabled:opacity-60 text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                        >
                            {kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}
