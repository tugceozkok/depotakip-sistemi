import { useEffect, useMemo, useState } from 'react';
import { Plus, AlertCircle } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import HiyerarsiDrawer from '../components/HiyerarsiDrawer';
import HiyerarsiAgaci from '../components/HiyerarsiAgaci';
import { buildTwoLevelTree } from '../utils/hierarchyTree';
import type { EnvanterKalemi, Location } from '../types';

export default function Lokasyonlar() {
    const { isAdmin } = useAuth();
    const [lokasyonlar, setLokasyonlar] = useState<Location[]>([]);
    // Silme öncesi proaktif uyarı için: bu lokasyonda kayıtlı cihaz var mı (backend zaten
    // "bu lokasyonda kayıtlı cihazlar var, silinemez" diye reddediyor — burada sadece
    // kullanıcıyı "Silinsin mi?" onayından ÖNCE bilgilendiriyoruz).
    const [cihazliLokasyonIdler, setCihazliLokasyonIdler] = useState<Set<number>>(new Set());
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [duzenlenecekLokasyon, setDuzenlenecekLokasyon] = useState<Location | null>(null);
    const [varsayilanUstId, setVarsayilanUstId] = useState<number | null>(null);

    const agac = useMemo(() => buildTwoLevelTree(lokasyonlar), [lokasyonlar]);

    const fetchLokasyonlar = () => {
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<Location[]>('/lokasyon/liste?sadeceAktifler=false'),
            api.get<EnvanterKalemi[]>('/envanter/liste'),
        ])
            .then(([lokasyonData, envanterData]) => {
                setLokasyonlar(lokasyonData);
                setCihazliLokasyonIdler(new Set(envanterData.filter((c) => c.lokasyon).map((c) => c.lokasyon!.id)));
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Lokasyonlar yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca lokasyon listesini çeker
        fetchLokasyonlar();
    }, []);

    const handleYeniLokasyon = () => {
        setDuzenlenecekLokasyon(null);
        setVarsayilanUstId(null);
        setIsDrawerOpen(true);
    };

    const handleAltEkle = (ustLokasyonId: number) => {
        setDuzenlenecekLokasyon(null);
        setVarsayilanUstId(ustLokasyonId);
        setIsDrawerOpen(true);
    };

    const handleDuzenle = (lokasyon: Location) => {
        setDuzenlenecekLokasyon(lokasyon);
        setVarsayilanUstId(null);
        setIsDrawerOpen(true);
    };

    const [zorlaSilLokasyon, setZorlaSilLokasyon] = useState<Location | null>(null);

    const handleSil = async (lokasyon: Location, force = false) => {
        setHata(null);
        setZorlaSilLokasyon(null);
        try {
            await api.delete(`/lokasyon/${lokasyon.id}`, force);
            fetchLokasyonlar();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Lokasyon silinemedi.');
            if (!force && isAdmin) setZorlaSilLokasyon(lokasyon);
        }
    };

    return (
        <div className="p-8 min-h-full flex flex-col relative">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Lokasyonlar</h1>
                </div>
                <button
                    onClick={handleYeniLokasyon}
                    className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                >
                    <Plus size={18} />
                    Yeni Lokasyon
                </button>
            </div>

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center justify-between gap-3 text-sm text-red-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} className="text-red-500 shrink-0" />
                        <span>{hata}</span>
                    </div>
                    {zorlaSilLokasyon && (
                        <button
                            onClick={() => handleSil(zorlaSilLokasyon, true)}
                            className="shrink-0 text-xs font-semibold text-red-700 border border-red-300 rounded px-2 py-1 hover:bg-red-100"
                        >
                            Yine de sil
                        </button>
                    )}
                </div>
            )}

            {yukleniyor ? (
                <div className="bg-white border border-gray-200 rounded-md px-4 py-8 text-center text-gray-400 text-sm">Yükleniyor...</div>
            ) : (
                <HiyerarsiAgaci
                    koklar={agac}
                    bosMesaj="Lokasyon bulunamadı."
                    onDuzenle={handleDuzenle}
                    onAltEkle={handleAltEkle}
                    onSil={handleSil}
                    silUyariMesaji={(l) => (cihazliLokasyonIdler.has(l.id) ? 'Bu lokasyonda kayıtlı demirbaş bulunmaktadır. Silinsin mi?' : null)}
                />
            )}

            <HiyerarsiDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                onSuccess={fetchLokasyonlar}
                baslikTekil="Lokasyon"
                adOrnek="Örn: Bilgisayar Mühendisliği - Lab 3"
                anaKalmaZorunluMesaji="Bu lokasyonun alt lokasyonları olduğu için Ana lokasyon olarak kalmak zorunda."
                ekleEndpoint="/lokasyon/ekle"
                guncelleEndpointOnEki="/lokasyon"
                tumOgeler={lokasyonlar}
                duzenlenecek={duzenlenecekLokasyon}
                varsayilanUstId={varsayilanUstId}
            />

        </div>
    );
}
