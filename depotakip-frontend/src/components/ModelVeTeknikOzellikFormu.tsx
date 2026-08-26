import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { Pencil, Trash2, Check, X as XIcon } from 'lucide-react';
import { KATEGORI_OZELLIK_SABLONU, type OzellikAlanTanimi } from '../utils/teknikOzellikSemasi';
import { otomatikUrunAdiUret } from '../utils/otomatikUrunAdi';
import SecimVeEkleAlani from './SecimVeEkleAlani';
import OzellikEkleFormu from './OzellikEkleFormu';
import { useOzelTeknikOzellikAlanlari } from '../hooks/useOzelTeknikOzellikAlanlari';
import type { ModelTemelForm, OzellikSatiri } from '../utils/modelForm';
import type { Category } from '../types';

interface ModelVeTeknikOzellikFormuProps {
    form: ModelTemelForm;
    setForm: Dispatch<SetStateAction<ModelTemelForm>>;
    ozellikler: OzellikSatiri[];
    setOzellikler: Dispatch<SetStateAction<OzellikSatiri[]>>;
    seciliKategori: Category | null | undefined;
    duzenlemeModu?: boolean;
}

export default function ModelVeTeknikOzellikFormu({
    form,
    setForm,
    ozellikler,
    setOzellikler,
    seciliKategori,
    duzenlemeModu = false,
}: ModelVeTeknikOzellikFormuProps) {
    const sarfMalzemeMi = seciliKategori?.tip === 'SARF_MALZEME';
    const seciliKategoriAdi = seciliKategori?.name;

    const sablonAlanlari = useMemo(
        () => (seciliKategoriAdi ? KATEGORI_OZELLIK_SABLONU[seciliKategoriAdi] ?? [] : []),
        [seciliKategoriAdi],
    );

    const { alanlar: ozelAlanlar, alanEkle: ozelAlanEkle, alanGuncelle: ozelAlanGuncelle, alanSil: ozelAlanSil } = useOzelTeknikOzellikAlanlari(seciliKategori?.id ?? null);
    const tumAlanlar: OzellikAlanTanimi[] = useMemo(
        () => [
            ...sablonAlanlari,
            ...ozelAlanlar.map((o): OzellikAlanTanimi => ({ key: o.alanAnahtari, label: o.alanEtiketi, tip: 'secim' })),
        ],
        [sablonAlanlari, ozelAlanlar],
    );

    const [duzenlenenAlanId, setDuzenlenenAlanId] = useState<number | null>(null);
    const [yeniAlanEtiketi, setYeniAlanEtiketi] = useState('');
    const [alanHata, setAlanHata] = useState<string | null>(null);

    const otomatikAd = useMemo(
        () => otomatikUrunAdiUret(seciliKategoriAdi, ozellikler, form.marka, form.model),
        [seciliKategoriAdi, ozellikler, form.marka, form.model],
    );
    useEffect(() => {
        if (form.ad !== otomatikAd) setForm((f) => ({ ...f, ad: otomatikAd }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [otomatikAd]);

    const sablonAlanGuncelle = (key: string, deger: string) => {
        setOzellikler((o) => {
            const mevcut = o.some((satir) => satir.anahtar === key);
            if (mevcut) return o.map((satir) => (satir.anahtar === key ? { ...satir, deger } : satir));
            return [...o, { anahtar: key, deger }];
        });
    };

    const handleAlanEtiketiKaydet = async (alanId: number) => {
        const temiz = yeniAlanEtiketi.trim();
        if (!temiz) return;
        setAlanHata(null);
        try {
            await ozelAlanGuncelle(alanId, temiz);
            setDuzenlenenAlanId(null);
        } catch (err) {
            setAlanHata(err instanceof Error ? err.message : 'Alan güncellenemedi.');
        }
    };

    const handleAlanSil = async (alanId: number) => {
        setAlanHata(null);
        try {
            await ozelAlanSil(alanId);
        } catch (err) {
            setAlanHata(err instanceof Error ? err.message : 'Alan silinemedi.');
        }
    };

    return (
        <>
            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">Ürün Adı (otomatik)</label>
                <div className="w-full border border-gray-200 bg-gray-50 rounded-lg px-4 py-2.5 text-gray-700">
                    {otomatikAd || <span className="text-gray-400">Kategori seçilince oluşturulur</span>}
                </div>
                <p className="text-xs text-gray-400 mt-1">
                    Marka/model (girildiyse) ve seçtiğiniz teknik özelliklerden otomatik oluşturulur — aynı ürünün
                    farklı isimlerle tekrar tekrar kaydedilmesini (ve stoğun bölünmesini) önler.
                </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Marka</label>
                    <input
                        type="text"
                        placeholder="İsteğe bağlı"
                        value={form.marka}
                        onChange={(e) => setForm((f) => ({ ...f, marka: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Model</label>
                    <input
                        type="text"
                        placeholder="İsteğe bağlı"
                        value={form.model}
                        onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            {sarfMalzemeMi && (
                <div className="flex flex-col">
                    <label className="text-sm text-gray-600 mb-1">Stok Adedi</label>
                    {duzenlemeModu ? (
                        <div className="w-full border border-gray-200 bg-gray-50 rounded-lg px-4 py-2.5 text-gray-700">
                            {form.stokAdedi || 0} adet
                        </div>
                    ) : (
                        <input
                            type="number"
                            min={0}
                            placeholder="Örn: 20"
                            value={form.stokAdedi}
                            onChange={(e) => setForm((f) => ({ ...f, stokAdedi: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    )}
                </div>
            )}

            {alanHata && (
                <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{alanHata}</p>
            )}

            {tumAlanlar.length > 0 && (
                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2">
                        {seciliKategoriAdi} — Teknik Özellikler
                    </h3>
                    {tumAlanlar.map((alan) => {
                        const ozelAlan = ozelAlanlar.find((o) => o.alanAnahtari === alan.key);
                        return (
                            <div key={alan.key} className="flex flex-col">
                                <div className="flex items-center justify-between mb-1">
                                    {ozelAlan && duzenlenenAlanId === ozelAlan.id ? (
                                        <div className="flex items-center gap-1.5 flex-1 mr-2">
                                            <input
                                                type="text"
                                                autoFocus
                                                value={yeniAlanEtiketi}
                                                onChange={(e) => setYeniAlanEtiketi(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleAlanEtiketiKaydet(ozelAlan.id);
                                                    if (e.key === 'Escape') setDuzenlenenAlanId(null);
                                                }}
                                                className="border border-blue-300 rounded px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleAlanEtiketiKaydet(ozelAlan.id)}
                                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                                title="Kaydet"
                                            >
                                                <Check size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDuzenlenenAlanId(null)}
                                                className="p-1 text-gray-400 hover:bg-gray-100 rounded"
                                                title="Vazgeç"
                                            >
                                                <XIcon size={14} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <label className="text-sm text-gray-600">{alan.label}</label>
                                            {ozelAlan && (
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setDuzenlenenAlanId(ozelAlan.id);
                                                            setYeniAlanEtiketi(ozelAlan.alanEtiketi);
                                                        }}
                                                        className="p-0.5 text-gray-400 hover:text-blue-600 rounded transition-colors"
                                                        title="Alan Başlığını Düzenle"
                                                    >
                                                        <Pencil size={12} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAlanSil(ozelAlan.id)}
                                                        className="p-0.5 text-gray-400 hover:text-red-600 rounded transition-colors"
                                                        title="Alanı Sil / Pasife Al"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {alan.tip === 'secim' ? (
                                    <SecimVeEkleAlani
                                        listeAnahtari={`${seciliKategori?.id}:${alan.key}`}
                                        value={ozellikler.find((o) => o.anahtar === alan.key)?.deger ?? ''}
                                        onChange={(deger) => sablonAlanGuncelle(alan.key, deger)}
                                        varsayilanSecenekler={alan.secenekler}
                                    />
                                ) : (
                                    <input
                                        type="text"
                                        placeholder={alan.placeholder}
                                        value={ozellikler.find((o) => o.anahtar === alan.key)?.deger ?? ''}
                                        onChange={(e) => sablonAlanGuncelle(alan.key, e.target.value)}
                                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <OzellikEkleFormu devreDisi={!seciliKategori} alanEkle={ozelAlanEkle} />
        </>
    );
}
