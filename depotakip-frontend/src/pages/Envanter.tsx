import { useEffect, useMemo, useState } from 'react';
import { Edit, ArrowRightLeft, RotateCcw, Download, AlertCircle, Pencil, Trash2, Check, X as XIcon, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useRefresh } from '../context/RefreshContext';
import LokasyonIkiAsamaliSecici from '../components/LokasyonIkiAsamaliSecici';
import Pagination, { SAYFA_BOYUTU } from '../components/Pagination';
import { buildTwoLevelTree, flattenTwoLevelTree, DROPDOWN_ALT_KATEGORI_ONEKI } from '../utils/hierarchyTree';
import { disaAktarCsv } from '../utils/csvExport';
import type { Category, CihazDurumu, EnvanterKalemi, Location, UrunKatalog } from '../types';

const DURUM_ETIKETLERI: Record<CihazDurumu, string> = {
    DEPODA: 'Depoda',
    KULLANIMDA: 'Zimmetli',
    BAKIMDA: 'Bakımda',
    HURDA: 'Hurda',
};

const DURUM_RENKLERI: Record<CihazDurumu, string> = {
    DEPODA: 'bg-amber-100 text-amber-700',
    KULLANIMDA: 'bg-emerald-100 text-emerald-700',
    BAKIMDA: 'bg-orange-100 text-orange-700',
    HURDA: 'bg-gray-200 text-gray-600',
};

export default function Envanter() {
    const navigate = useNavigate();
    const { envanterVersion } = useRefresh();
    const [searchParams, setSearchParams] = useSearchParams();

    const [envanter, setEnvanter] = useState<EnvanterKalemi[]>([]);
    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    const [lokasyonlar, setLokasyonlar] = useState<Location[]>([]);
    const [urunKataloglari, setUrunKataloglari] = useState<UrunKatalog[]>([]);
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [durumFiltre, setDurumFiltre] = useState<CihazDurumu | ''>('');
    const [kategoriFiltre, setKategoriFiltre] = useState('');
    const [lokasyonFiltre, setLokasyonFiltre] = useState('');
    const [modelFiltre, setModelFiltre] = useState('');
    const [departmanFiltre, setDepartmanFiltre] = useState('');
    const [metinFiltre, setMetinFiltre] = useState('');

    useEffect(() => {
        // Dashboard'daki tıklanabilir kartlar/grafikler veya Header'daki arama kutusu
        // "?durum=...&kategori=...&q=..." gibi query parametreleriyle bu sayfaya
        // yönlendirdiğinde filtre state'lerini URL ile senkronize eder.
        // eslint-disable-next-line react-hooks/set-state-in-effect -- URL query parametreleri dıştan gelen bir giriş
        setDurumFiltre((searchParams.get('durum')?.toUpperCase() as CihazDurumu | null) ?? '');
        setKategoriFiltre(searchParams.get('kategori') ?? '');
        setLokasyonFiltre(searchParams.get('lokasyon') ?? '');
        setModelFiltre(searchParams.get('model') ?? '');
        setDepartmanFiltre(searchParams.get('departman') ?? '');
        setMetinFiltre(searchParams.get('q') ?? '');
    }, [searchParams]);

    // Filtreler kullanıcı tarafından değiştirildiğinde URL'e de yansıtır
    // (böylece mevcut filtreli görünüm linki paylaşılabilir/yer imine eklenebilir).
    const guncelleFiltre = (anahtar: string, deger: string) => {
        setSearchParams((onceki) => {
            const yeni = new URLSearchParams(onceki);
            if (deger) yeni.set(anahtar, deger);
            else yeni.delete(anahtar);
            return yeni;
        });
    };

    const [silOnayId, setSilOnayId] = useState<number | null>(null);

    const fetchEnvanter = () => {
        setYukleniyor(true);
        setHata(null);
        api.get<EnvanterKalemi[]>('/envanter/liste')
            .then(setEnvanter)
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Envanter yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- envanterVersion değişince listeyi yeniden çeker
        fetchEnvanter();
    }, [envanterVersion]);

    useEffect(() => {
        Promise.all([
            api.get<Category[]>('/kategori/liste'),
            api.get<Location[]>('/lokasyon/liste'),
            api.get<UrunKatalog[]>('/katalog/liste'),
        ]).then(([kategoriData, lokasyonData, katalogData]) => {
            // Sarf malzemeler (Toner, Pil/Batarya, Kablolar vb.) barkodsuz/merkezi stok sayaçlı
            // oldukları için Envanter'de asla satır olarak görünmezler — bu kategorileri filtre
            // dropdown'ında göstermek, seçildiğinde hep boş sonuç dönen ölü bir seçenek olurdu.
            setKategoriler(kategoriData.filter((k) => k.tip !== 'SARF_MALZEME'));
            setLokasyonlar(lokasyonData);
            setUrunKataloglari(katalogData);
        }).catch(() => {
            // filtre dropdown'ları için ikincil veri; sessizce yoksay
        });
    }, []);

    // Seçili kategori filtresinin path'i: kategori hiyerarşik olduğundan (ör. "bilgisayarlar.masaustu"),
    // bir üst (kök) kategori seçildiğinde altındaki tüm alt kategorilerin cihazlarını da eşleştirmek gerekir.
    const secilenKategoriPath = useMemo(() => {
        if (!kategoriFiltre) return null;
        return kategoriler.find((k) => String(k.id) === kategoriFiltre)?.path ?? null;
    }, [kategoriFiltre, kategoriler]);

    // Lokasyon da hiyerarşik (ör. "muhendislik_fakultesi.bilgisayar_muhendisligi"): bir Birim
    // (kök/fakülte) seçildiğinde altındaki tüm Altbirimlerin (bölümlerin) cihazlarını da kapsamalı.
    const secilenLokasyonPath = useMemo(() => {
        if (!lokasyonFiltre) return null;
        return lokasyonlar.find((l) => String(l.id) === lokasyonFiltre)?.path ?? null;
    }, [lokasyonFiltre, lokasyonlar]);

    // Departman filtresi de aynı şekilde hiyerarşi-duyarlı olmalı
    const secilenDepartmanPath = useMemo(() => {
        if (!departmanFiltre) return null;
        return lokasyonlar.find((l) => String(l.id) === departmanFiltre)?.path ?? null;
    }, [departmanFiltre, lokasyonlar]);

    const filtrelenenEnvanter = useMemo(() => {
        const terim = metinFiltre.trim().toLowerCase();
        return envanter.filter((cihaz) => {
            if (durumFiltre && cihaz.durum !== durumFiltre) return false;
            if (secilenKategoriPath) {
                const p = cihaz.urunKatalog?.kategori?.path;
                if (!p || (p !== secilenKategoriPath && !p.startsWith(`${secilenKategoriPath}.`))) return false;
            }
            if (secilenLokasyonPath) {
                const p = cihaz.lokasyon?.path;
                if (!p || (p !== secilenLokasyonPath && !p.startsWith(`${secilenLokasyonPath}.`))) return false;
            }
            if (modelFiltre && String(cihaz.urunKatalog?.id) !== modelFiltre) return false;
            if (secilenDepartmanPath) {
                const p = cihaz.zimmetliPersonel?.departman?.path;
                if (!p || (p !== secilenDepartmanPath && !p.startsWith(`${secilenDepartmanPath}.`))) return false;
            }
            if (terim) {
                const alanlar = [
                    cihaz.barkod,
                    cihaz.seriNo,
                    cihaz.tasinirKayitNo,
                    cihaz.urunKatalog?.ad,
                    cihaz.urunKatalog?.marka,
                    cihaz.urunKatalog?.model,
                ];
                if (!alanlar.some((alan) => alan?.toLowerCase().includes(terim))) return false;
            }
            return true;
        });
    }, [envanter, durumFiltre, secilenKategoriPath, secilenLokasyonPath, modelFiltre, secilenDepartmanPath, metinFiltre]);

    const [sayfa, setSayfa] = useState(1);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- filtre değişince ilk sayfaya döner
        setSayfa(1);
    }, [durumFiltre, secilenKategoriPath, secilenLokasyonPath, modelFiltre, secilenDepartmanPath, metinFiltre]);
    const toplamSayfa = Math.max(1, Math.ceil(filtrelenenEnvanter.length / SAYFA_BOYUTU));
    const gosterilenSayfa = Math.min(sayfa, toplamSayfa);
    const sayfalanmisEnvanter = filtrelenenEnvanter.slice(
        (gosterilenSayfa - 1) * SAYFA_BOYUTU,
        gosterilenSayfa * SAYFA_BOYUTU,
    );

    const handleDisaAktar = () => {
        const basliklar = ['Barkod', 'Taşınır Kayıt No', 'Seri No', 'Ürün', 'Marka', 'Model', 'Kategori', 'Durum', 'Lokasyon', 'Zimmetli Personel', 'Departman'];
        const satirlar = filtrelenenEnvanter.map((cihaz) => [
            cihaz.barkod,
            cihaz.tasinirKayitNo ?? '',
            cihaz.seriNo ?? '',
            cihaz.urunKatalog?.ad ?? '',
            cihaz.urunKatalog?.marka ?? '',
            cihaz.urunKatalog?.model ?? '',
            cihaz.urunKatalog?.kategori?.name ?? '',
            DURUM_ETIKETLERI[cihaz.durum],
            cihaz.lokasyon?.name ?? '',
            cihaz.zimmetliPersonel ? `${cihaz.zimmetliPersonel.ad} ${cihaz.zimmetliPersonel.soyad}` : '',
            cihaz.zimmetliPersonel?.departman?.name ?? '',
        ]);
        disaAktarCsv(`envanter-${new Date().toISOString().slice(0, 10)}.csv`, basliklar, satirlar);
    };

    // "Sayaç" filtreler: her model/departman seçeneğinin yanında kaç cihaz
    // olduğunu gösterir (mevcut diğer filtrelerden bağımsız, tüm envanter baz alınır)
    const modelSayilari = useMemo(() => {
        const sayac = new Map<number, number>();
        envanter.forEach((cihaz) => {
            const id = cihaz.urunKatalog?.id;
            if (id != null) sayac.set(id, (sayac.get(id) ?? 0) + 1);
        });
        return sayac;
    }, [envanter]);

    const departmanSayilari = useMemo(() => {
        const sayac = new Map<number, number>();
        envanter.forEach((cihaz) => {
            const id = cihaz.zimmetliPersonel?.departman?.id;
            if (id != null) sayac.set(id, (sayac.get(id) ?? 0) + 1);
        });
        return sayac;
    }, [envanter]);

    const handleDuzenle = (cihaz: EnvanterKalemi) => {
        navigate(`/envanter/${cihaz.barkod}/duzenle`);
    };

    const handleSil = async (cihaz: EnvanterKalemi) => {
        setHata(null);
        try {
            await api.delete(`/envanter/${cihaz.id}`);
            setSilOnayId(null);
            fetchEnvanter();
        } catch (err) {
            // Örn: cihaz üzerinde hareket kaydı varsa backend silmeyi reddedip net bir hata mesajı döner
            setHata(err instanceof ApiError ? err.message : 'Cihaz silinemedi.');
            setSilOnayId(null);
        }
    };

    return (
        <div className="p-8 h-full flex flex-col relative">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Demirbaşlar</h1>
                </div>
            </div>

            <div className="flex justify-between items-end mb-4">
                <div className="flex flex-wrap gap-6">
                    <div className="flex flex-col">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Ara</label>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                            <input
                                type="text"
                                value={metinFiltre}
                                onChange={(e) => {
                                    setMetinFiltre(e.target.value);
                                    guncelleFiltre('q', e.target.value);
                                }}
                                placeholder="Barkod, seri no, marka, model..."
                                className="border border-gray-200 rounded-md pl-7 pr-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Durum</label>
                        <select
                            value={durumFiltre}
                            onChange={(e) => {
                                setDurumFiltre(e.target.value as CihazDurumu | '');
                                guncelleFiltre('durum', e.target.value);
                            }}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-36"
                        >
                            <option value="">Tümü</option>
                            {(Object.keys(DURUM_ETIKETLERI) as CihazDurumu[]).map((d) => (
                                <option key={d} value={d}>{DURUM_ETIKETLERI[d]}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Kategori</label>
                        <select
                            value={kategoriFiltre}
                            onChange={(e) => {
                                setKategoriFiltre(e.target.value);
                                guncelleFiltre('kategori', e.target.value);
                            }}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
                        >
                            <option value="">Tüm kategoriler</option>
                            {flattenTwoLevelTree(buildTwoLevelTree(kategoriler)).map(({ item: k, depth }) => (
                                <option key={k.id} value={k.id}>
                                    {depth === 1 ? `${DROPDOWN_ALT_KATEGORI_ONEKI}${k.name}` : k.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Lokasyon</label>
                        <LokasyonIkiAsamaliSecici
                            lokasyonlar={lokasyonlar}
                            value={lokasyonFiltre}
                            onChange={(v) => {
                                setLokasyonFiltre(v);
                                guncelleFiltre('lokasyon', v);
                            }}
                            fakulteBosEtiket="Tüm Fakülteler"
                            bolumBosEtiket="Tüm Bölümler"
                            zorunluBolum={false}
                            selectClassName="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
                        />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Model</label>
                        <select
                            value={modelFiltre}
                            onChange={(e) => {
                                setModelFiltre(e.target.value);
                                guncelleFiltre('model', e.target.value);
                            }}
                            className="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
                        >
                            <option value="">Tüm modeller ({envanter.length})</option>
                            {urunKataloglari.filter((u) => u.kategori.tip !== 'SARF_MALZEME').map((u) => (
                                <option key={u.id} value={u.id}>
                                    {[u.marka, u.model ?? u.ad].filter(Boolean).join(' ')} ({modelSayilari.get(u.id) ?? 0})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Zimmetli Departman</label>
                        <LokasyonIkiAsamaliSecici
                            lokasyonlar={lokasyonlar}
                            value={departmanFiltre}
                            onChange={(v) => {
                                setDepartmanFiltre(v);
                                guncelleFiltre('departman', v);
                            }}
                            fakulteBosEtiket="Tüm Fakülteler"
                            bolumBosEtiket="Tüm Bölümler"
                            zorunluBolum={false}
                            selectClassName="border border-gray-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
                            bolumEtiketOlustur={(b) => `${b.name} (${departmanSayilari.get(b.id) ?? 0})`}
                        />
                    </div>
                </div>

                <button
                    onClick={handleDisaAktar}
                    disabled={filtrelenenEnvanter.length === 0}
                    className="flex items-center gap-2 border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 px-4 py-2 rounded-md text-sm font-medium transition-colors h-[38px]"
                >
                    <Download size={16} />
                    Dışa Aktar
                </button>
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
                            <th className="px-6 py-4">Barkod</th>
                            <th className="px-6 py-4">Demirbaş</th>
                            <th className="px-6 py-4">Durum</th>
                            <th className="px-6 py-4">Birim / Personel</th>
                            <th className="px-6 py-4 text-right">İşlemler</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {yukleniyor && (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-gray-400">Yükleniyor...</td>
                            </tr>
                        )}

                        {!yukleniyor && filtrelenenEnvanter.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-gray-400">Kayıt bulunamadı.</td>
                            </tr>
                        )}

                        {!yukleniyor && sayfalanmisEnvanter.map((cihaz) => (
                            <tr
                                key={cihaz.id}
                                onClick={() => navigate(`/envanter/${cihaz.barkod}`)}
                                className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                            >
                                <td className="px-6 py-4">
                                    <div className="font-semibold text-gray-900">{cihaz.barkod}</div>
                                    <div className="text-xs text-gray-400">{cihaz.tasinirKayitNo}</div>
                                </td>
                                <td className="px-6 py-4 font-medium text-gray-800">
                                    {[cihaz.urunKatalog?.marka, cihaz.urunKatalog?.model ?? cihaz.urunKatalog?.ad].filter(Boolean).join(' ')}
                                </td>
                                <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${DURUM_RENKLERI[cihaz.durum]}`}>
                      {DURUM_ETIKETLERI[cihaz.durum]}
                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        {cihaz.zimmetliPersonel ? (
                                            <span className="font-medium text-gray-800">
                                                {cihaz.zimmetliPersonel.ad} {cihaz.zimmetliPersonel.soyad}
                                                {cihaz.zimmetliPersonel.departman && (
                                                    <span className="text-xs text-gray-400 font-normal"> — {cihaz.zimmetliPersonel.departman.name}</span>
                                                )}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 font-medium">Atanmamış</span>
                                        )}
                                        <span className="text-xs text-gray-500 mt-0.5">{cihaz.lokasyon?.name ?? '-'}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                    {silOnayId === cihaz.id ? (
                                        <div className="flex justify-end items-center gap-2 bg-red-50 border border-red-100 rounded px-2 py-1">
                                            <span className="text-xs text-red-700 font-medium">Silinsin mi?</span>
                                            <button onClick={() => handleSil(cihaz)} className="p-1 text-red-600 hover:bg-red-100 rounded" title="Evet, sil">
                                                <Check size={14} />
                                            </button>
                                            <button onClick={() => setSilOnayId(null)} className="p-1 text-gray-500 hover:bg-gray-200 rounded" title="Vazgeç">
                                                <XIcon size={14} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex justify-end gap-2">

                                            <button
                                                onClick={() => navigate(`/envanter/${cihaz.barkod}`)}
                                                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                title="Detay"
                                            >
                                                <Edit size={16} />
                                            </button>

                                            <button
                                                onClick={() => navigate(`/islemler/servis-kaydi?barkod=${cihaz.barkod}`)}
                                                className="p-1.5 text-blue-500 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                                title="Servis Kaydı"
                                            >
                                                <ArrowRightLeft size={16} />
                                            </button>

                                            <button
                                                onClick={() => navigate(`/envanter/${cihaz.barkod}`)}
                                                className="p-1.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors"
                                                title="Hareket Geçmişi"
                                            >
                                                <RotateCcw size={16} />
                                            </button>

                                            <button
                                                onClick={() => handleDuzenle(cihaz)}
                                                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                                                title="Düzenle"
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                onClick={() => setSilOnayId(cihaz.id)}
                                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                title="Sil"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>

                <div className="border-t border-gray-200 p-4 flex items-center justify-between text-sm text-gray-500 bg-gray-50/30 mt-auto">
                    <span>
                        Toplam {filtrelenenEnvanter.length} sonuçtan{' '}
                        {filtrelenenEnvanter.length === 0 ? 0 : (gosterilenSayfa - 1) * SAYFA_BOYUTU + 1}-
                        {Math.min(gosterilenSayfa * SAYFA_BOYUTU, filtrelenenEnvanter.length)} arası gösteriliyor
                    </span>
                    <Pagination sayfa={gosterilenSayfa} toplamSayfa={toplamSayfa} onSayfaDegistir={setSayfa} />
                </div>
            </div>

        </div>
    );
}
