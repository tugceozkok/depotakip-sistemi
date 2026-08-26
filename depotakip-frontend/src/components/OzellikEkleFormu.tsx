import { useState } from 'react';
import { Plus, X as XIcon } from 'lucide-react';
import type { TeknikOzellikAlani } from '../types';

interface OzellikEkleFormuProps {
    devreDisi: boolean;
    // Çağıran taraftan (ModelVeTeknikOzellikFormu) geçirilir — aynı useOzelTeknikOzellikAlanlari
    // hook örneğini paylaşmak için: burada AYRI bir hook örneği çağrılırsa eklenen alan, formdaki
    // alan listesinin bağlı olduğu state'e değil kendi izole state'ine yazılır ve forma anında
    // yansımaz.
    alanEkle: (alanEtiketi: string, secenekler: string[]) => Promise<TeknikOzellikAlani>;
}

// Ürün ekleme formunda, seçili kategorinin sabit teknik özellik şablonunda (bkz.
// utils/teknikOzellikSemasi.ts) olmayan yeni bir özelliği kullanıcının kendisinin kalıcı
// olarak eklemesini sağlar: bir başlık (örn. "Tip") + altına istediği kadar (1..N) seçenek
// (örn. "DDR3", "DDR4"). Eklenen özellik o kategorideki TÜM ürünlerde kalıcı olarak görünür
// (bkz. useOzelTeknikOzellikAlanlari). Büyük harf/baş harf normalizasyonu backend'de yapılır,
// burada girilen metin olduğu gibi gönderilir.
export default function OzellikEkleFormu({ devreDisi, alanEkle }: OzellikEkleFormuProps) {
    const [acik, setAcik] = useState(false);
    const [baslik, setBaslik] = useState('');
    const [secenekler, setSecenekler] = useState<string[]>(['']);
    const [ekleniyor, setEkleniyor] = useState(false);
    const [ekleHata, setEkleHata] = useState<string | null>(null);

    const kapat = () => {
        setAcik(false);
        setBaslik('');
        setSecenekler(['']);
        setEkleHata(null);
    };

    const secenekGuncelle = (index: number, deger: string) => {
        setSecenekler((mevcut) => mevcut.map((s, i) => (i === index ? deger : s)));
    };

    const secenekSil = (index: number) => {
        setSecenekler((mevcut) => (mevcut.length === 1 ? [''] : mevcut.filter((_, i) => i !== index)));
    };

    const doluSecenekSayisi = secenekler.filter((s) => s.trim()).length;
    const kaydedilebilir = !!baslik.trim() && doluSecenekSayisi > 0 && !ekleniyor;

    const kaydet = async () => {
        if (!kaydedilebilir) return;
        setEkleniyor(true);
        setEkleHata(null);
        try {
            await alanEkle(baslik.trim(), secenekler.map((s) => s.trim()).filter(Boolean));
            kapat();
        } catch (err) {
            setEkleHata(err instanceof Error ? err.message : 'Özellik eklenemedi.');
        } finally {
            setEkleniyor(false);
        }
    };

    if (!acik) {
        return (
            <button
                type="button"
                onClick={() => setAcik(true)}
                disabled={devreDisi}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-300 rounded-lg px-4 py-2.5 text-sm text-gray-500 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
                <Plus size={16} /> Özellik Ekle
            </button>
        );
    }

    return (
        <div className="border border-blue-200 bg-blue-50/40 rounded-lg p-4 space-y-3">
            <div className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">Başlık</label>
                <input
                    type="text"
                    autoFocus
                    placeholder="Örn: Tip"
                    value={baslik}
                    onChange={(e) => setBaslik(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>

            <div className="flex flex-col gap-2">
                <label className="text-sm text-gray-600">Seçenekler</label>
                {secenekler.map((secenek, index) => (
                    <div key={index} className="flex gap-2 items-center">
                        <input
                            type="text"
                            placeholder="Seçenek değeri"
                            value={secenek}
                            onChange={(e) => secenekGuncelle(index, e.target.value)}
                            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="button"
                            onClick={() => secenekSil(index)}
                            className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100"
                            title="Satırı sil"
                        >
                            <XIcon size={14} />
                        </button>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => setSecenekler((mevcut) => [...mevcut, ''])}
                    className="self-start flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                    <Plus size={14} /> Seçenek Ekle
                </button>
            </div>

            {ekleHata && <p className="text-xs text-red-600">{ekleHata}</p>}

            <div className="flex gap-2 pt-1">
                <button
                    type="button"
                    onClick={kaydet}
                    disabled={!kaydedilebilir}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {ekleniyor ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <button
                    type="button"
                    onClick={kapat}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-100"
                >
                    Vazgeç
                </button>
            </div>
        </div>
    );
}
