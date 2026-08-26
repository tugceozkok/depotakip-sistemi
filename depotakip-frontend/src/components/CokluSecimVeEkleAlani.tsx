import { useState } from 'react';
import { Plus, Check, X as XIcon } from 'lucide-react';
import { useListeDegerleri } from '../hooks/useListeDegerleri';

interface CokluSecimVeEkleAlaniProps {
    listeAnahtari: string;
    value: string[];
    onChange: (value: string[]) => void;
}

// SecimVeEkleAlani'nın çoklu seçim (checkbox) hali — "Yapılan İşlemler" gibi bir
// kayıtta birden fazla etiketin aynı anda seçilebildiği alanlarda kullanılır.
export default function CokluSecimVeEkleAlani({ listeAnahtari, value, onChange }: CokluSecimVeEkleAlaniProps) {
    const { degerler, ekle, hata } = useListeDegerleri(listeAnahtari);
    const [eklemeModu, setEklemeModu] = useState(false);
    const [yeniDeger, setYeniDeger] = useState('');
    const [ekleniyor, setEkleniyor] = useState(false);
    const [ekleHata, setEkleHata] = useState<string | null>(null);

    const toggle = (deger: string) => {
        onChange(value.includes(deger) ? value.filter((d) => d !== deger) : [...value, deger]);
    };

    const eklemeyiOnayla = async () => {
        const temiz = yeniDeger.trim();
        if (!temiz) return;
        setEkleniyor(true);
        setEkleHata(null);
        try {
            const eklenen = await ekle(temiz);
            onChange([...value, eklenen]);
            setYeniDeger('');
            setEklemeModu(false);
        } catch (err) {
            setEkleHata(err instanceof Error ? err.message : 'Değer eklenemedi.');
        } finally {
            setEkleniyor(false);
        }
    };

    const [aramaMetni, setAramaMetni] = useState('');
    const filtrelenmisDegerler = degerler.filter((d) =>
        !aramaMetni.trim() || d.deger.toLowerCase().includes(aramaMetni.trim().toLowerCase())
    );

    return (
        <div className="space-y-2">
            {degerler.length > 6 && (
                <input
                    type="text"
                    placeholder="İşlem ara..."
                    value={aramaMetni}
                    onChange={(e) => setAramaMetni(e.target.value)}
                    className="w-48 border border-gray-200 rounded px-2.5 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 mb-1"
                />
            )}
            <div className="flex flex-wrap gap-2">
                {filtrelenmisDegerler.map((d) => {
                    const secili = value.includes(d.deger);
                    return (
                        <button
                            type="button"
                            key={d.id}
                            onClick={() => toggle(d.deger)}
                            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                                secili
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'bg-white border-gray-300 text-gray-700 hover:border-blue-300'
                            }`}
                        >
                            {d.deger}
                        </button>
                    );
                })}

                {eklemeModu ? (
                    <div className="flex gap-1 items-center">
                        <input
                            type="text"
                            autoFocus
                            placeholder="Yeni etiket..."
                            value={yeniDeger}
                            onChange={(e) => setYeniDeger(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') { e.preventDefault(); eklemeyiOnayla(); }
                                if (e.key === 'Escape') { setEklemeModu(false); setYeniDeger(''); setEkleHata(null); }
                            }}
                            className="border border-blue-300 rounded-full px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-36"
                        />
                        <button type="button" onClick={eklemeyiOnayla} disabled={ekleniyor || !yeniDeger.trim()} className="p-1.5 rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50" title="Ekle">
                            <Check size={14} />
                        </button>
                        <button type="button" onClick={() => { setEklemeModu(false); setYeniDeger(''); setEkleHata(null); }} className="p-1.5 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100" title="Vazgeç">
                            <XIcon size={14} />
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setEklemeModu(true)}
                        className="px-3 py-1.5 rounded-full text-sm border border-dashed border-gray-300 text-gray-500 hover:border-blue-300 hover:text-blue-600 flex items-center gap-1"
                    >
                        <Plus size={14} /> Yeni ekle
                    </button>
                )}
            </div>
            {(hata || ekleHata) && <p className="text-xs text-red-600">{hata ?? ekleHata}</p>}
        </div>
    );
}
