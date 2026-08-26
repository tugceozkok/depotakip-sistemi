import { useEffect, useState } from 'react';
import { Plus, AlertCircle, User, Pencil, Trash2, Check, X as XIcon } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import PersonelDrawer from '../components/PersonelDrawer';
import Pagination, { SAYFA_BOYUTU } from '../components/Pagination';
import type { EnvanterKalemi, Personel as PersonelTipi } from '../types';

const buttonClass =
    'flex items-center gap-1.5 border border-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-100 transition-colors bg-white text-gray-700';

export default function PersonelYonetimi() {
    const { isAdmin } = useAuth();
    const [personeller, setPersoneller] = useState<PersonelTipi[]>([]);
    // Silme öncesi proaktif uyarı için: bu personele zimmetli cihaz var mı (backend zaten
    // "bu personele zimmetli cihazlar var, silinemez" diye reddediyor — burada kullanıcıyı
    // "Silinsin mi?" onayından ÖNCE bilgilendiriyoruz).
    const [zimmetliPersonelIdler, setZimmetliPersonelIdler] = useState<Set<number>>(new Set());
    const [yukleniyor, setYukleniyor] = useState(true);
    const [hata, setHata] = useState<string | null>(null);

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [duzenlenecekPersonel, setDuzenlenecekPersonel] = useState<PersonelTipi | null>(null);
    const [silOnayId, setSilOnayId] = useState<number | null>(null);
    // Normal silme, zimmetli cihazı/geçmişi olan personelde backend tarafından reddedilir —
    // Admin ise reddedilen personeli burada tutup hata mesajının yanında "yine de sil" seçeneği sunuyoruz.
    const [zorlaSilPersonel, setZorlaSilPersonel] = useState<PersonelTipi | null>(null);

    const [sayfa, setSayfa] = useState(1);
    const toplamSayfa = Math.max(1, Math.ceil(personeller.length / SAYFA_BOYUTU));
    const gosterilenSayfa = Math.min(sayfa, toplamSayfa);
    const sayfalanmisPersoneller = personeller.slice(
        (gosterilenSayfa - 1) * SAYFA_BOYUTU,
        gosterilenSayfa * SAYFA_BOYUTU,
    );

    const fetchPersoneller = () => {
        setYukleniyor(true);
        setHata(null);
        Promise.all([
            api.get<PersonelTipi[]>('/personel/liste?sadeceAktifler=false'),
            api.get<EnvanterKalemi[]>('/envanter/liste'),
        ])
            .then(([personelData, envanterData]) => {
                setPersoneller(personelData);
                setZimmetliPersonelIdler(new Set(envanterData.filter((c) => c.zimmetliPersonel).map((c) => c.zimmetliPersonel!.id)));
            })
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Personel listesi yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sayfa açılınca personel listesini çeker
        fetchPersoneller();
    }, []);

    const handleYeniPersonel = () => {
        setDuzenlenecekPersonel(null);
        setIsDrawerOpen(true);
    };

    const handleDuzenle = (personel: PersonelTipi) => {
        setDuzenlenecekPersonel(personel);
        setIsDrawerOpen(true);
    };

    const handleAktiflestir = async (personel: PersonelTipi) => {
        setHata(null);
        try {
            await api.put(`/personel/${personel.id}`, {
                ad: personel.ad,
                soyad: personel.soyad,
                sicilNo: personel.sicilNo,
                unvan: personel.unvan,
                departmanId: personel.departman?.id,
                telefon: personel.telefon,
                eposta: personel.eposta,
                aktif: true,
            });
            fetchPersoneller();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Personel aktifleştirilemedi.');
        }
    };

    const handleSil = async (personel: PersonelTipi, force = false) => {
        setHata(null);
        setSilOnayId(null);
        setZorlaSilPersonel(null);
        try {
            await api.delete(`/personel/${personel.id}`, force);
            fetchPersoneller();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Personel silinemedi.');
            if (!force && isAdmin) setZorlaSilPersonel(personel);
        }
    };

    return (
        <div className="p-8 h-full flex flex-col relative">

            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Personel</h1>
                </div>
                <button
                    onClick={handleYeniPersonel}
                    className="flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                >
                    <Plus size={18} />
                    Yeni Personel
                </button>
            </div>

            {hata && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-center justify-between gap-3 text-sm text-red-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} className="text-red-500 shrink-0" />
                        <span>{hata}</span>
                    </div>
                    {zorlaSilPersonel && (
                        <button
                            onClick={() => handleSil(zorlaSilPersonel, true)}
                            className="shrink-0 text-xs font-semibold text-red-700 border border-red-300 rounded px-2 py-1 hover:bg-red-100"
                        >
                            Yine de sil
                        </button>
                    )}
                </div>
            )}

            <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
                <div className="flex items-center px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase">
                    <span className="flex-1">Ad Soyad</span>
                    <span className="w-28 shrink-0">Sicil No</span>
                    <span className="w-36 shrink-0">Unvan</span>
                    <span className="w-44 shrink-0">Departman</span>
                    <span className="w-36 shrink-0">İletişim</span>
                    <span className="w-24 shrink-0">Durum</span>
                    <span className="w-56 shrink-0 text-right">İşlemler</span>
                </div>

                {yukleniyor && (
                    <div className="px-4 py-8 text-center text-gray-400 text-sm">Yükleniyor...</div>
                )}

                {!yukleniyor && personeller.length === 0 && (
                    <div className="px-4 py-8 text-center text-gray-400 text-sm">Henüz personel eklenmemiş.</div>
                )}

                {!yukleniyor && sayfalanmisPersoneller.map((p) => (
                    <div key={p.id} className={`flex items-center px-4 py-3 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors ${p.aktif === false ? 'bg-gray-50/60 opacity-80' : ''}`}>
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                            <User size={16} className="text-blue-500 shrink-0" />
                            <span className={`font-semibold truncate ${p.aktif === false ? 'text-gray-500 line-through' : 'text-gray-900'}`}>{p.ad} {p.soyad}</span>
                        </div>
                        <span className="w-28 shrink-0 text-gray-600 truncate">{p.sicilNo}</span>
                        <span className="w-36 shrink-0 text-gray-600 truncate">{p.unvan ?? '-'}</span>
                        <span className="w-44 shrink-0 text-gray-600 truncate" title={p.departman?.name}>{p.departman?.name ?? '-'}</span>
                        <div className="w-36 shrink-0 flex flex-col text-gray-500 truncate">
                            <span>{p.telefon ?? '-'}</span>
                            <span className="text-xs text-gray-400 truncate">{p.eposta ?? ''}</span>
                        </div>
                        <div className="w-24 shrink-0">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                p.aktif !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                            }`}>
                                {p.aktif !== false ? 'Aktif' : 'Pasif'}
                            </span>
                        </div>
                        <div className="w-56 shrink-0 flex items-center justify-end gap-2">
                            {silOnayId === p.id ? (
                                <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded px-2 py-1 max-w-xs">
                                    <span className="text-xs text-red-700 font-medium">
                                        {zimmetliPersonelIdler.has(p.id)
                                            ? 'Bu personele zimmetli demirbaş bulunmaktadır. Silinsin mi?'
                                            : 'Silinsin mi?'}
                                    </span>
                                    <button onClick={() => handleSil(p)} className="p-1 text-red-600 hover:bg-red-100 rounded shrink-0" title="Evet, sil">
                                        <Check size={14} />
                                    </button>
                                    <button onClick={() => setSilOnayId(null)} className="p-1 text-gray-500 hover:bg-gray-200 rounded shrink-0" title="Vazgeç">
                                        <XIcon size={14} />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <button onClick={() => handleDuzenle(p)} className={buttonClass}>
                                        <Pencil size={14} />
                                        Düzenle
                                    </button>
                                    {p.aktif === false ? (
                                        <button onClick={() => handleAktiflestir(p)} className={buttonClass}>
                                            <Check size={14} className="text-emerald-600" />
                                            Aktifleştir
                                        </button>
                                    ) : (
                                        <button onClick={() => setSilOnayId(p.id)} className={buttonClass}>
                                            <Trash2 size={14} />
                                            Sil
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {toplamSayfa > 1 && (
                <div className="flex justify-end mt-4">
                    <Pagination sayfa={gosterilenSayfa} toplamSayfa={toplamSayfa} onSayfaDegistir={setSayfa} />
                </div>
            )}

            <PersonelDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                onSuccess={fetchPersoneller}
                duzenlenecek={duzenlenecekPersonel}
            />

        </div>
    );
}
