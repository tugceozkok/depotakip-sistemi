import { useEffect, useMemo, useState } from 'react';
import { buildTwoLevelTree, type HierarchyItem } from '../utils/hierarchyTree';

interface LokasyonIkiAsamaliSeciciProps<T extends HierarchyItem> {
    lokasyonlar: T[];
    // Seçili sonuç: bölüm seçildiyse bölümün id'si, çocuğu olmayan (tek seviyeli)
    // bir fakülte seçildiyse doğrudan onun id'si; hiçbiri seçili değilse ''
    value: string;
    onChange: (value: string) => void;
    fakulteBosEtiket: string;
    bolumBosEtiket: string;
    // true: bölümü olan bir fakülte seçildiğinde, bölüm seçilene kadar value boş kalır
    // (Zimmet & İşlem, Yeni Cihaz gibi somut bir lokasyon FK'sı gereken formlarda kullanılır).
    // false: fakülte seçilir seçilmez value = fakülte id olur (filtrelerde kullanılır;
    // "sadece bu fakülte" filtresi olarak geçerlidir, bölüm seçilirse daha da daraltılır).
    zorunluBolum?: boolean;
    selectClassName: string;
    bolumEtiketOlustur?: (bolum: T) => string;
}

// 155+ alt birim olabilen bir kurumda tek düz listeden seçim yapmak zahmetli
// olduğundan, iki aşamalı (önce Fakülte, sonra o fakültenin Bölümleri) bir seçici.
// Category ve Location ikisi de aynı {id, name, path} şeklini paylaştığından
// (bkz. utils/hierarchyTree.ts) bu bileşen ikisi için de kullanılabilir.
export default function LokasyonIkiAsamaliSecici<T extends HierarchyItem>({
    lokasyonlar,
    value,
    onChange,
    fakulteBosEtiket,
    bolumBosEtiket,
    zorunluBolum = true,
    selectClassName,
    bolumEtiketOlustur,
}: LokasyonIkiAsamaliSeciciProps<T>) {
    const agac = useMemo(() => buildTwoLevelTree(lokasyonlar), [lokasyonlar]);
    const [fakulteId, setFakulteId] = useState('');

    // value dışarıdan değiştiğinde (ör. düzenleme modu açılırken mevcut kayıt yüklenirken)
    // hangi fakültenin altında olduğunu bulup senkronize eder.
    useEffect(() => {
        if (!value) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- value dıştan gelen bir giriş (düzenleme modu / filtre senkronizasyonu)
            setFakulteId('');
            return;
        }
        const dogrudanFakulte = agac.find((kok) => String(kok.item.id) === value);
        if (dogrudanFakulte) {
            setFakulteId(value);
            return;
        }
        const ebeveynFakulte = agac.find((kok) => kok.children.some((c) => String(c.id) === value));
        setFakulteId(ebeveynFakulte ? String(ebeveynFakulte.item.id) : '');
    }, [value, agac]);

    const seciliFakulte = agac.find((kok) => String(kok.item.id) === fakulteId);
    const bolumSecenekleri = seciliFakulte?.children ?? [];
    const bolumId = bolumSecenekleri.some((b) => String(b.id) === value) ? value : '';

    const handleFakulteChange = (yeniId: string) => {
        setFakulteId(yeniId);
        if (!yeniId) {
            onChange('');
            return;
        }
        const kok = agac.find((k) => String(k.item.id) === yeniId);
        const bolumuYok = !kok || kok.children.length === 0;
        onChange(bolumuYok || !zorunluBolum ? yeniId : '');
    };

    const [aramaMetni, setAramaMetni] = useState('');
    const filtrelenmisAgac = useMemo(() => {
        if (!aramaMetni.trim()) return agac;
        const q = aramaMetni.toLowerCase();
        return agac.filter(
            (k) => k.item.name.toLowerCase().includes(q) || k.children.some((c) => c.name.toLowerCase().includes(q))
        );
    }, [agac, aramaMetni]);

    return (
        <div className="space-y-2">
            {agac.length > 8 && (
                <input
                    type="text"
                    placeholder="Birim ara..."
                    value={aramaMetni}
                    onChange={(e) => setAramaMetni(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
            )}
            <select
                value={fakulteId}
                onChange={(e) => handleFakulteChange(e.target.value)}
                className={selectClassName}
            >
                <option value="">{fakulteBosEtiket}</option>
                {filtrelenmisAgac.map((kok) => (
                    <option key={kok.item.id} value={kok.item.id}>{kok.item.name}</option>
                ))}
            </select>

            {seciliFakulte && seciliFakulte.children.length > 0 && (
                <select
                    value={bolumId}
                    onChange={(e) => onChange(e.target.value)}
                    className={selectClassName}
                >
                    <option value="">{bolumBosEtiket}</option>
                    {bolumSecenekleri.map((bolum) => (
                        <option key={bolum.id} value={bolum.id}>
                            {bolumEtiketOlustur ? bolumEtiketOlustur(bolum) : bolum.name}
                        </option>
                    ))}
                </select>
            )}
        </div>
    );
}
