import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import LokasyonIkiAsamaliSecici from './LokasyonIkiAsamaliSecici';
import type { Location, Personel, PersonelRequest } from '../types';

interface PersonelDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    // Doluysa form düzenleme modunda açılır (PUT), boşsa yeni kayıt modunda (POST)
    duzenlenecek?: Personel | null;
}

// Serbest metin girilmesin diye sabit, kapalı bir unvan listesi (backend'de ayrı bir
// tablo yok; veri tutarlılığı burada, arayüz seviyesinde sağlanıyor)
const UNVAN_SECENEKLERI = [
    'Prof. Dr.',
    'Doç. Dr.',
    'Dr. Öğr. Üyesi',
    'Öğr. Gör.',
    'Arş. Gör.',
    'Uzman',
    'Teknisyen',
    'Tekniker',
    'İdari Personel',
] as const;

const bosForm = { ad: '', soyad: '', sicilNo: '', unvan: '', departmanId: '', telefon: '', eposta: '' };

export default function PersonelDrawer({ isOpen, onClose, onSuccess, duzenlenecek = null }: PersonelDrawerProps) {
    const [form, setForm] = useState(bosForm);
    const [aktif, setAktif] = useState(true);
    const [departmanlar, setDepartmanlar] = useState<Location[]>([]);
    const [hata, setHata] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    const duzenlemeModu = duzenlenecek !== null;

    useEffect(() => {
        if (!isOpen) return;

        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca formu doldurur/sıfırlar ve departman listesini çeker
        setHata(null);
        api.get<Location[]>('/lokasyon/liste?sadeceAktifler=true')
            .then((list) => setDepartmanlar(list.filter((l) => l.aktif !== false)))
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Departman listesi yüklenemedi.'));

        if (duzenlenecek) {
            setForm({
                ad: duzenlenecek.ad,
                soyad: duzenlenecek.soyad,
                sicilNo: duzenlenecek.sicilNo,
                unvan: duzenlenecek.unvan ?? '',
                departmanId: duzenlenecek.departman ? String(duzenlenecek.departman.id) : '',
                telefon: duzenlenecek.telefon ?? '',
                eposta: duzenlenecek.eposta ?? '',
            });
            setAktif(duzenlenecek.aktif !== false);
        } else {
            setForm(bosForm);
            setAktif(true);
        }
    }, [isOpen, duzenlenecek]);

    const handleClose = () => {
        setForm(bosForm);
        setAktif(true);
        setHata(null);
        onClose();
    };

    const handleSubmit = async () => {
        setHata(null);

        if (!form.ad.trim() || !form.soyad.trim() || !form.sicilNo.trim()) {
            setHata('Lütfen ad, soyad ve sicil no alanlarını girin.');
            return;
        }

        const request: PersonelRequest = {
            ad: form.ad.trim(),
            soyad: form.soyad.trim(),
            sicilNo: form.sicilNo.trim(),
            aktif,
            ...(form.unvan ? { unvan: form.unvan } : {}),
            ...(form.departmanId ? { departmanId: Number(form.departmanId) } : {}),
            ...(form.telefon.trim() ? { telefon: form.telefon.trim() } : {}),
            ...(form.eposta.trim() ? { eposta: form.eposta.trim() } : {}),
        };

        setKaydediliyor(true);
        try {
            if (duzenlenecek) {
                await api.put(`/personel/${duzenlenecek.id}`, request);
            } else {
                await api.post('/personel/ekle', request);
            }
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Personel kaydedilemedi.');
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
                    <h2 className="text-xl font-bold text-gray-900">{duzenlemeModu ? 'Personeli Düzenle' : 'Yeni Personel'}</h2>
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

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Ad</label>
                            <input
                                type="text"
                                value={form.ad}
                                onChange={(e) => setForm((f) => ({ ...f, ad: e.target.value }))}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Soyad</label>
                            <input
                                type="text"
                                value={form.soyad}
                                onChange={(e) => setForm((f) => ({ ...f, soyad: e.target.value }))}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Sicil No</label>
                        <input
                            type="text"
                            placeholder="Örn: SC001"
                            value={form.sicilNo}
                            onChange={(e) => setForm((f) => ({ ...f, sicilNo: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Unvan</label>
                            <select
                                value={form.unvan}
                                onChange={(e) => setForm((f) => ({ ...f, unvan: e.target.value }))}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                                <option value="">— Seçiniz —</option>
                                {UNVAN_SECENEKLERI.map((unvan) => (
                                    <option key={unvan} value={unvan}>{unvan}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Departman</label>
                            <LokasyonIkiAsamaliSecici
                                lokasyonlar={departmanlar}
                                value={form.departmanId}
                                onChange={(v) => setForm((f) => ({ ...f, departmanId: v }))}
                                fakulteBosEtiket="Fakülte Seçiniz"
                                bolumBosEtiket="Bölüm Seçiniz"
                                selectClassName="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            />
                            {departmanlar.length === 0 && (
                                <p className="text-xs text-gray-400 mt-1">Henüz kayıtlı lokasyon/departman yok.</p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Telefon</label>
                        <input
                            type="text"
                            placeholder="İsteğe bağlı"
                            value={form.telefon}
                            onChange={(e) => setForm((f) => ({ ...f, telefon: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">E-posta</label>
                        <input
                            type="email"
                            placeholder="İsteğe bağlı"
                            value={form.eposta}
                            onChange={(e) => setForm((f) => ({ ...f, eposta: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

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
