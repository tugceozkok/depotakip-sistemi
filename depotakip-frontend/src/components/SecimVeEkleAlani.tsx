import { useState } from 'react';
import { Plus, Check, X as XIcon, Pencil, Trash2, SlidersHorizontal, AlertCircle } from 'lucide-react';
import { useListeDegerleri } from '../hooks/useListeDegerleri';
import type { ListeDegeri } from '../types';

interface SecimVeEkleAlaniProps {
    listeAnahtari: string;
    value: string;
    onChange: (value: string) => void;
    bosEtiket?: string;
    className?: string;
    varsayilanSecenekler?: string[];
}

export default function SecimVeEkleAlani({ listeAnahtari, value, onChange, bosEtiket = '— Seçiniz —', className, varsayilanSecenekler }: SecimVeEkleAlaniProps) {
    const { degerler, ekle, guncelle, sil, hata, yenile } = useListeDegerleri(listeAnahtari, true);
    const { degerler: tumDegerler, yenile: tumYenile } = useListeDegerleri(listeAnahtari, false);

    const [eklemeModu, setEklemeModu] = useState(false);
    const [yonetimAcik, setYonetimAcik] = useState(false);
    const [yeniDeger, setYeniDeger] = useState('');
    const [ekleniyor, setEkleniyor] = useState(false);
    const [ekleHata, setEkleHata] = useState<string | null>(null);

    // Yönetim modunda satır bazlı düzenleme state'i
    const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
    const [duzenlenenMetin, setDuzenlenenMetin] = useState('');
    const [yonetimHata, setYonetimHata] = useState<string | null>(null);
    const [islemSuruyor, setIslemSuruyor] = useState(false);

    const dbDegerSeti = new Set(degerler.map((d) => d.deger));
    const gosterilecekDegerler = [
        ...degerler.map((d) => d.deger),
        ...(varsayilanSecenekler ?? []).filter((s) => !dbDegerSeti.has(s)),
    ];

    const secimYap = (secilen: string) => {
        onChange(secilen);
        if (secilen && !dbDegerSeti.has(secilen)) {
            ekle(secilen).catch(() => {});
        }
    };

    const selectClassName = className ?? 'w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white';

    const eklemeyiOnayla = async () => {
        const temiz = yeniDeger.trim();
        if (!temiz) return;
        setEkleniyor(true);
        setEkleHata(null);
        try {
            const eklenen = await ekle(temiz);
            onChange(eklenen);
            setYeniDeger('');
            setEklemeModu(false);
            tumYenile();
        } catch (err) {
            setEkleHata(err instanceof Error ? err.message : 'Değer eklenemedi.');
        } finally {
            setEkleniyor(false);
        }
    };

    const handleDuzenlemeBaslat = (item: ListeDegeri) => {
        setDuzenlenenId(item.id);
        setDuzenlenenMetin(item.deger);
        setYonetimHata(null);
    };

    const handleDuzenlemeKaydet = async (item: ListeDegeri) => {
        const temiz = duzenlenenMetin.trim();
        if (!temiz) return;
        setIslemSuruyor(true);
        setYonetimHata(null);
        try {
            const guncel = await guncelle(item.id, temiz, item.aktif);
            if (value === item.deger) {
                onChange(guncel.deger);
            }
            setDuzenlenenId(null);
            yenile();
            tumYenile();
        } catch (err) {
            setYonetimHata(err instanceof Error ? err.message : 'Güncelleme yapılamadı.');
        } finally {
            setIslemSuruyor(false);
        }
    };

    const handleDurumDegistir = async (item: ListeDegeri) => {
        setIslemSuruyor(true);
        setYonetimHata(null);
        try {
            const yeniAktif = item.aktif === false;
            await guncelle(item.id, item.deger, yeniAktif);
            yenile();
            tumYenile();
        } catch (err) {
            setYonetimHata(err instanceof Error ? err.message : 'Durum değiştirilemedi.');
        } finally {
            setIslemSuruyor(false);
        }
    };

    const handleSil = async (id: number, silinenDeger: string) => {
        setIslemSuruyor(true);
        setYonetimHata(null);
        try {
            await sil(id);
            if (value === silinenDeger) {
                onChange('');
            }
            yenile();
            tumYenile();
        } catch (err) {
            setYonetimHata(err instanceof Error ? err.message : 'Silme işlemi yapılamadı.');
        } finally {
            setIslemSuruyor(false);
        }
    };

    if (eklemeModu) {
        return (
            <div className="flex flex-col gap-1">
                <div className="flex gap-2">
                    <input
                        type="text"
                        autoFocus
                        placeholder="Yeni değer yazın..."
                        value={yeniDeger}
                        onChange={(e) => setYeniDeger(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') { e.preventDefault(); eklemeyiOnayla(); }
                            if (e.key === 'Escape') { setEklemeModu(false); setYeniDeger(''); setEkleHata(null); }
                        }}
                        className="flex-1 border border-blue-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        type="button"
                        onClick={eklemeyiOnayla}
                        disabled={ekleniyor || !yeniDeger.trim()}
                        className="px-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        title="Ekle"
                    >
                        <Check size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={() => { setEklemeModu(false); setYeniDeger(''); setEkleHata(null); }}
                        className="px-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors"
                        title="Vazgeç"
                    >
                        <XIcon size={16} />
                    </button>
                </div>
                {ekleHata && <p className="text-xs text-red-600">{ekleHata}</p>}
            </div>
        );
    }

    return (
        <>
            <div className="flex flex-col gap-1">
                <div className="flex gap-2">
                    <select value={value} onChange={(e) => secimYap(e.target.value)} className={selectClassName}>
                        <option value="">{bosEtiket}</option>
                        {gosterilecekDegerler.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => setEklemeModu(true)}
                        className="px-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 hover:text-blue-600 hover:border-blue-300 transition-colors shrink-0"
                        title="Yeni seçenek ekle"
                    >
                        <Plus size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={() => { setYonetimAcik(true); tumYenile(); }}
                        className="px-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 hover:text-blue-600 hover:border-blue-300 transition-colors shrink-0"
                        title="Seçenekleri yönet / düzenle"
                    >
                        <SlidersHorizontal size={15} />
                    </button>
                </div>
                {hata && <p className="text-xs text-red-600">{hata}</p>}
            </div>

            {yonetimAcik && (
                <div className="fixed inset-0 bg-brand-dark/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl border border-gray-200 max-w-lg w-full p-6 flex flex-col max-h-[85vh]">
                        <div className="flex justify-between items-center pb-4 border-b border-gray-100 mb-4">
                            <h3 className="font-bold text-gray-900 text-lg">Seçenekleri Yönet</h3>
                            <button
                                type="button"
                                onClick={() => { setYonetimAcik(false); setDuzenlenenId(null); setYonetimHata(null); }}
                                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <XIcon size={18} />
                            </button>
                        </div>

                        {yonetimHata && (
                            <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center gap-2 text-sm text-red-700">
                                <AlertCircle size={16} className="text-red-500 shrink-0" />
                                <span>{yonetimHata}</span>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                            {tumDegerler.length === 0 && (
                                <p className="text-sm text-gray-400 text-center py-6">Kayıtlı seçenek bulunamadı.</p>
                            )}

                            {tumDegerler.map((item) => (
                                <div
                                    key={item.id}
                                    className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                                        item.aktif === false
                                            ? 'bg-gray-50/70 border-gray-200 opacity-80'
                                            : 'bg-white border-gray-200 hover:border-gray-300'
                                    }`}
                                >
                                    {duzenlenenId === item.id ? (
                                        <div className="flex items-center gap-2 flex-1 mr-2">
                                            <input
                                                type="text"
                                                autoFocus
                                                value={duzenlenenMetin}
                                                onChange={(e) => setDuzenlenenMetin(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleDuzenlemeKaydet(item);
                                                    if (e.key === 'Escape') setDuzenlenenId(null);
                                                }}
                                                className="flex-1 border border-blue-300 rounded px-2.5 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleDuzenlemeKaydet(item)}
                                                disabled={islemSuruyor}
                                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                                title="Kaydet"
                                            >
                                                <Check size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDuzenlenenId(null)}
                                                className="p-1 text-gray-400 hover:bg-gray-100 rounded"
                                                title="Vazgeç"
                                            >
                                                <XIcon size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className={`text-sm font-medium ${item.aktif === false ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                                                {item.deger}
                                            </span>
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                                item.aktif !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                                            }`}>
                                                {item.aktif !== false ? 'Aktif' : 'Pasif'}
                                            </span>
                                        </div>
                                    )}

                                    {duzenlenenId !== item.id && (
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => handleDuzenlemeBaslat(item)}
                                                disabled={islemSuruyor}
                                                className="p-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors text-xs font-medium inline-flex items-center gap-1"
                                                title="Düzenle"
                                            >
                                                <Pencil size={14} />
                                                Düzenle
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDurumDegistir(item)}
                                                disabled={islemSuruyor}
                                                className={`px-2 py-1 rounded transition-colors text-xs font-medium ${
                                                    item.aktif !== false
                                                        ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                                                        : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                                }`}
                                            >
                                                {item.aktif !== false ? 'Pasife Al' : 'Aktifleştir'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleSil(item.id, item.deger)}
                                                disabled={islemSuruyor}
                                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                title="Sil"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                            <button
                                type="button"
                                onClick={() => { setYonetimAcik(false); setDuzenlenenId(null); setYonetimHata(null); }}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                                Kapat
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
