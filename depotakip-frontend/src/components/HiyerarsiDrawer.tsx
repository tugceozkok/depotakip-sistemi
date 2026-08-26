import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { HierarchyItem } from '../utils/hierarchyTree';
import { buildPath, buildTwoLevelTree, getParentPath } from '../utils/hierarchyTree';

interface HiyerarsiDrawerProps<T extends HierarchyItem> {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    baslikTekil: string; // "Kategori" | "Lokasyon"
    adOrnek: string; // input placeholder'ı için örnek
    anaKalmaZorunluMesaji: string; // alt öğesi olan bir öğe düzenlenirken gösterilen uyarı metni
    ekleEndpoint: string; // örn: "/kategori/ekle"
    guncelleEndpointOnEki: string; // örn: "/kategori" (id sona eklenir)
    tumOgeler: T[];
    duzenlenecek?: T | null;
    varsayilanUstId?: number | null;
    // Sadece Kategori gibi bazı kullanımlarda gereken ek form alanları (örn. Davranış Tipi
    // seçici) — Ad/Üst öge alanlarının arasına gömülür. Değeri çağıran taraf yönetir.
    ekstraFormAlani?: ReactNode;
    // ekstraFormAlani ile toplanan veriler; kaydet çağrısında {name, path} ile birleştirilir.
    ekstraRequestVerisi?: Record<string, unknown>;
}

export default function HiyerarsiDrawer<T extends HierarchyItem>({
    isOpen,
    onClose,
    onSuccess,
    baslikTekil,
    adOrnek,
    anaKalmaZorunluMesaji,
    ekleEndpoint,
    guncelleEndpointOnEki,
    tumOgeler,
    duzenlenecek = null,
    varsayilanUstId = null,
    ekstraFormAlani,
    ekstraRequestVerisi,
}: HiyerarsiDrawerProps<T>) {
    const [name, setName] = useState('');
    const [ustId, setUstId] = useState('');
    const [aktif, setAktif] = useState(true);
    const [hata, setHata] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    // Düzenleme modunda ad/üst öğe gerçekten değişmediyse path'i olduğu gibi korumak için
    const [orijinalAd, setOrijinalAd] = useState('');
    const [orijinalUstId, setOrijinalUstId] = useState('');

    const duzenlemeModu = duzenlenecek !== null;

    const agac = useMemo(() => buildTwoLevelTree(tumOgeler), [tumOgeler]);
    const koklar = useMemo(() => agac.map((d) => d.item), [agac]);

    // Düzenlenen öğe zaten alt öğeleri olan bir Ana kategori/lokasyon ise, ona üst
    // atamak 3. seviye oluşturur (kurallara aykırı) — bu yüzden Ana kalmaya zorlanır.
    const duzenlenenKokDugumu = duzenlenecek ? agac.find((d) => d.item.id === duzenlenecek.id) : undefined;
    const anaKalmakZorunda = !!duzenlenenKokDugumu && duzenlenenKokDugumu.children.length > 0;

    const ustSecenekleri = koklar.filter((k) => k.id !== duzenlenecek?.id);

    // Normal arayüz akışında üst öge seçimi sadece Ana (kök) ögelerle sınırlı olduğu için
    // 3. seviye bir hiyerarşi oluşturulamaz — ama veri backend/API üzerinden doğrudan
    // bozulmuşsa (beklenmeyen 3. seviye), gerçek üst öge kökler arasında olmayabilir ve
    // dropdown yanlışlıkla "Ana (Kök)" seçiliymiş gibi görünür. Bu durumda kullanıcıyı
    // uyarırız — path hesaplaması yine de doğru üst ögeyi kullanır (aşağıdaki olusanPath),
    // sadece görsel olarak kafa karıştırmasın diye bildirim gösterilir.
    const ustReferansiBozuk = duzenlemeModu && ustId !== '' && !ustSecenekleri.some((o) => String(o.id) === ustId);

    useEffect(() => {
        if (!isOpen) return;

        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca formu doldurur/sıfırlar
        setHata(null);

        if (duzenlenecek) {
            setName(duzenlenecek.name);
            setOrijinalAd(duzenlenecek.name);
            setAktif(duzenlenecek.aktif !== false);

            const ustPath = getParentPath(duzenlenecek.path);
            const ustOge = ustPath ? tumOgeler.find((o) => o.path === ustPath) : undefined;
            const id = ustOge ? String(ustOge.id) : '';
            setUstId(id);
            setOrijinalUstId(id);
        } else {
            setName('');
            setOrijinalAd('');
            setOrijinalUstId('');
            setAktif(true);
            setUstId(varsayilanUstId ? String(varsayilanUstId) : '');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, duzenlenecek, varsayilanUstId]);

    const secilenUstOge = tumOgeler.find((o) => String(o.id) === ustId);

    // Ad ve üst öğe değişmediyse mevcut path'i koru; biri değiştiyse yeniden hesapla.
    const pathDegismeliMi = !duzenlenecek || name !== orijinalAd || ustId !== orijinalUstId;
    const olusanPath = pathDegismeliMi ? buildPath(secilenUstOge?.path ?? null, name) : duzenlenecek.path;

    const handleClose = () => {
        setHata(null);
        onClose();
    };

    const handleSubmit = async () => {
        setHata(null);

        if (!name.trim()) {
            setHata(`Lütfen ${baslikTekil.toLowerCase()} adını girin.`);
            return;
        }

        const request = { name: name.trim(), path: olusanPath, aktif, ...ekstraRequestVerisi };

        setKaydediliyor(true);
        try {
            if (duzenlenecek) {
                await api.put(`${guncelleEndpointOnEki}/${duzenlenecek.id}`, request);
            } else {
                await api.post(ekleEndpoint, request);
            }
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : `${baslikTekil} kaydedilemedi.`);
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
                    <h2 className="text-xl font-bold text-gray-900">
                        {duzenlemeModu ? `${baslikTekil} Düzenle` : `Yeni ${baslikTekil}`}
                    </h2>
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
                        <label className="text-sm text-gray-600 mb-1">{baslikTekil} Adı</label>
                        <input
                            type="text"
                            placeholder={adOrnek}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {ekstraFormAlani}

                    {anaKalmakZorunda ? (
                        <p className="text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded-lg p-3">
                            {anaKalmaZorunluMesaji}
                        </p>
                    ) : (
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Üst {baslikTekil}</label>
                            <select
                                value={ustId}
                                onChange={(e) => setUstId(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                                <option value="">— Ana {baslikTekil} —</option>
                                {ustSecenekleri.map((oge) => (
                                    <option key={oge.id} value={oge.id}>{oge.name}</option>
                                ))}
                            </select>
                            {ustReferansiBozuk && (
                                <p className="text-xs text-amber-600 mt-1">
                                    Bu {baslikTekil.toLowerCase()}nin üst ögesi bu listede görünmüyor (beklenmeyen bir hiyerarşi seviyesi olabilir).
                                    Bu alanı değiştirmezseniz mevcut konumu korunur.
                                </p>
                            )}
                        </div>
                    )}

                    {duzenlemeModu && (
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Durum</label>
                            <select
                                value={aktif ? 'aktif' : 'pasif'}
                                onChange={(e) => setAktif(e.target.value === 'aktif')}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                                <option value="aktif">Aktif</option>
                                <option value="pasif">Pasif</option>
                            </select>
                        </div>
                    )}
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
