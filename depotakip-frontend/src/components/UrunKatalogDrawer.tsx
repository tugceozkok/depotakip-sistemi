import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import ModelVeTeknikOzellikFormu from './ModelVeTeknikOzellikFormu';
import { bosModelForm, type ModelTemelForm, type OzellikSatiri } from '../utils/modelForm';
import { buildTwoLevelTree, flattenTwoLevelTree, DROPDOWN_ALT_KATEGORI_ONEKI } from '../utils/hierarchyTree';
import type { Category, UrunKatalog, UrunKatalogRequest } from '../types';

interface UrunKatalogDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    // Doluysa form düzenleme modunda açılır (PUT), boşsa yeni kayıt modunda (POST)
    duzenlenecek?: UrunKatalog | null;
    // "Ürün Kataloğu" sayfası sadece barkodlu cihazların bağlandığı marka/model tanımlarını
    // yönetir — sarf malzemeler kendi sayfasında (stok/Kullan akışıyla) yönetildiği için
    // buradan yanlışlıkla sarf malzeme kategorisi seçilmesini engellemek üzere kullanılır.
    kategoriTipHaric?: 'SARF_MALZEME';
}

export default function UrunKatalogDrawer({ isOpen, onClose, onSuccess, duzenlenecek = null, kategoriTipHaric }: UrunKatalogDrawerProps) {
    const [kategoriId, setKategoriId] = useState('');
    const [form, setForm] = useState<ModelTemelForm>(bosModelForm);
    const [ozellikler, setOzellikler] = useState<OzellikSatiri[]>([]);
    const [kategoriler, setKategoriler] = useState<Category[]>([]);
    // Aynı üründen (aynı kategori + isim, büyük/küçük harf ve boşluk farkı gözetmeden) ikinci
    // bir katalog kaydı açılmasını önlemek için mevcut kayıtlar burada tutulur — aksi halde
    // stok/envanter iki ayrı satıra bölünüyordu (katalogda zaten "Switch"/"Router" gibi
    // kategori+isim tekrarları oluşmuştu).
    const [mevcutUrunler, setMevcutUrunler] = useState<UrunKatalog[]>([]);
    const [hata, setHata] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    const duzenlemeModu = duzenlenecek !== null;

    useEffect(() => {
        if (!isOpen) return;

        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca formu doldurur/sıfırlar ve kategori listesini çeker
        setHata(null);
        api.get<Category[]>('/kategori/liste?sadeceAktifler=true')
            .then((list) => setKategoriler(list.filter((k) => k.aktif !== false)))
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Kategori listesi yüklenemedi.'));
        api.get<UrunKatalog[]>('/katalog/liste')
            .then(setMevcutUrunler)
            .catch(() => {
                // Tekilleştirme kontrolü için ikincil veri; yüklenemezse sessizce yoksay,
                // backend zaten kendi tarafında da tutarlılık kontrolü yapabilir.
            });

        if (duzenlenecek) {
            setKategoriId(String(duzenlenecek.kategori.id));
            setForm({
                ad: duzenlenecek.ad,
                marka: duzenlenecek.marka ?? '',
                model: duzenlenecek.model ?? '',
                stokAdedi: duzenlenecek.stokAdedi != null ? String(duzenlenecek.stokAdedi) : '',
            });
            setOzellikler(
                Object.entries(duzenlenecek.teknikOzellikler ?? {}).map(([anahtar, deger]) => ({
                    anahtar,
                    deger: String(deger),
                })),
            );
        } else {
            setKategoriId('');
            setForm(bosModelForm);
            setOzellikler([]);
        }
    }, [isOpen, duzenlenecek]);

    const handleClose = () => {
        setKategoriId('');
        setForm(bosModelForm);
        setOzellikler([]);
        setHata(null);
        onClose();
    };

    const secilebilirKategoriler = kategoriTipHaric
        ? kategoriler.filter((k) => k.tip !== kategoriTipHaric)
        : kategoriler;
    const seciliKategori = kategoriler.find((k) => String(k.id) === kategoriId);
    const sarfMalzemeMi = seciliKategori?.tip === 'SARF_MALZEME';

    const handleSubmit = async () => {
        setHata(null);

        if (!form.ad.trim()) {
            setHata('Lütfen ürün adını girin.');
            return;
        }
        if (!kategoriId) {
            setHata('Lütfen kategori seçin.');
            return;
        }
        if (sarfMalzemeMi) {
            const stokAdediSayi = Number(form.stokAdedi);
            if (form.stokAdedi.trim() && (!Number.isInteger(stokAdediSayi) || stokAdediSayi < 0)) {
                setHata('Stok adedi 0 veya daha büyük bir tam sayı olmalı.');
                return;
            }
        }

        // İsim aynıysa YA DA marka+model ikisi de doluyken aynıysa (örn "Switch" adıyla
        // kaydedilen Cisco Catalyst 2960 ile "Cisco Catalyst 2960" adıyla ayrıca kaydedilen
        // aynı ürün gibi — katalogda böyle bir çift zaten mevcuttu) çakışma sayılır.
        const markaModelDolu = form.marka.trim() && form.model.trim();
        const cakisanUrun = mevcutUrunler.find((u) => {
            if (u.id === duzenlenecek?.id || u.kategori.id !== Number(kategoriId)) return false;
            if (u.ad.trim().toLowerCase() === form.ad.trim().toLowerCase()) return true;
            if (markaModelDolu && u.marka && u.model) {
                return u.marka.trim().toLowerCase() === form.marka.trim().toLowerCase()
                    && u.model.trim().toLowerCase() === form.model.trim().toLowerCase();
            }
            return false;
        });
        if (cakisanUrun) {
            setHata(`Bu ürün bu kategoride zaten kayıtlı: "${cakisanUrun.ad}"${(cakisanUrun.marka || cakisanUrun.model) ? ` (${[cakisanUrun.marka, cakisanUrun.model].filter(Boolean).join(' ')})` : ''}. Stoğun/envanterin bölünmemesi için mevcut ürünü kullanın.`);
            return;
        }

        const teknikOzellikler = ozellikler.reduce<Record<string, string>>((acc, satir) => {
            if (satir.anahtar.trim() && satir.deger.trim()) acc[satir.anahtar.trim()] = satir.deger.trim();
            return acc;
        }, {});

        const request: UrunKatalogRequest = {
            ad: form.ad.trim(),
            kategoriId: Number(kategoriId),
            ...(form.marka.trim() ? { marka: form.marka.trim() } : {}),
            ...(form.model.trim() ? { model: form.model.trim() } : {}),
            ...(Object.keys(teknikOzellikler).length > 0 ? { teknikOzellikler } : {}),
            ...(sarfMalzemeMi ? { stokAdedi: form.stokAdedi.trim() ? Number(form.stokAdedi) : 0 } : {}),
        };

        setKaydediliyor(true);
        try {
            if (duzenlenecek) {
                await api.put(`/katalog/${duzenlenecek.id}`, request);
            } else {
                await api.post('/katalog/ekle', request);
            }
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Ürün kaydedilemedi.');
        } finally {
            setKaydediliyor(false);
        }
    };

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 bg-brand-dark/20 backdrop-blur-sm z-40 transition-opacity"
                    onClick={handleClose}
                ></div>
            )}

            <div
                className={`fixed inset-y-0 right-0 w-[480px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">{duzenlemeModu ? 'Ürün Düzenle' : 'Yeni Ürün'}</h2>
                    <button onClick={handleClose} className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {hata && (
                        <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-3 flex items-start gap-2">
                            <AlertCircle size={18} className="shrink-0 mt-0.5" />
                            <span>{hata}</span>
                        </div>
                    )}

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Kategori</label>
                        <select
                            value={kategoriId}
                            onChange={(e) => setKategoriId(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        >
                            <option value="">Kategori Seçiniz</option>
                            {flattenTwoLevelTree(buildTwoLevelTree(secilebilirKategoriler)).map(({ item: k, depth }) => (
                                <option key={k.id} value={k.id}>
                                    {depth === 1 ? `${DROPDOWN_ALT_KATEGORI_ONEKI}${k.name}` : k.name}
                                </option>
                            ))}
                        </select>
                        {secilebilirKategoriler.length === 0 && (
                            <p className="text-xs text-gray-400 mt-1">Henüz kayıtlı kategori yok.</p>
                        )}
                    </div>

                    <ModelVeTeknikOzellikFormu
                        form={form}
                        setForm={setForm}
                        ozellikler={ozellikler}
                        setOzellikler={setOzellikler}
                        seciliKategori={seciliKategori}
                        duzenlemeModu={duzenlemeModu}
                    />
                </div>

                <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
                    <button onClick={handleClose} className="flex-1 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                        İptal
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={kaydediliyor}
                        className="flex-1 bg-brand-dark hover:bg-slate-800 disabled:opacity-60 text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                    >
                        {kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}
                    </button>
                </div>
            </div>
        </>
    );
}
