import { useEffect, useState } from 'react';
import { X, AlertCircle, PackagePlus } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { StokGirisiRequest, UrunKatalog } from '../types';

interface StokGirisiDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    urun: UrunKatalog | null;
    onSuccess: () => void;
}

// SarfMalzemeGonderDrawer'ın tersi yönü: depoya stok girişi. Hedef lokasyon yok
// (stok merkezi tek bir sayı olarak tutuluyor), sadece adet + opsiyonel not.
export default function StokGirisiDrawer({ isOpen, onClose, urun, onSuccess }: StokGirisiDrawerProps) {
    const [adet, setAdet] = useState('1');
    const [aciklama, setAciklama] = useState('');

    const [hata, setHata] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    useEffect(() => {
        if (!isOpen || !urun) return;

        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca form state'ini sıfırlar
        setAdet('1');
        setAciklama('');
        setHata(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, urun?.id]);

    const handleClose = () => {
        setHata(null);
        onClose();
    };

    const mevcutStok = urun?.stokAdedi ?? 0;

    const handleSubmit = async () => {
        setHata(null);

        if (!urun) return;

        const adetSayi = Number(adet);
        if (!adet.trim() || !Number.isInteger(adetSayi) || adetSayi < 1) {
            setHata('Lütfen geçerli bir adet girin (en az 1).');
            return;
        }

        const request: StokGirisiRequest = {
            urunKatalogId: urun.id,
            adet: adetSayi,
            ...(aciklama.trim() ? { aciklama: aciklama.trim() } : {}),
        };

        setKaydediliyor(true);
        try {
            await api.post('/hareket/stok-girisi', request);
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Stok girişi kaydedilemedi.');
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
                className={`fixed inset-y-0 right-0 w-[460px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">Sarf Malzeme Stok Girişi</h2>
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

                    {urun && (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 flex items-center gap-3">
                            <PackagePlus size={20} className="text-emerald-600 shrink-0" />
                            <div>
                                <div className="font-semibold text-emerald-900">{urun.ad}</div>
                                {(urun.marka || urun.model) && (
                                    <div className="text-xs text-emerald-700">{[urun.marka, urun.model].filter(Boolean).join(' ')}</div>
                                )}
                                <div className="text-xs text-emerald-700">Mevcut stok: {mevcutStok} adet</div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Eklenecek Adet</label>
                        <input
                            type="number"
                            min={1}
                            value={adet}
                            onChange={(e) => setAdet(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Açıklama (İsteğe bağlı)</label>
                        <input
                            type="text"
                            placeholder="Örn: Yıllık satın alma, fatura no vb."
                            value={aciklama}
                            onChange={(e) => setAciklama(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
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
                        {kaydediliyor ? 'Kaydediliyor...' : 'Stok Girişi Yap'}
                    </button>
                </div>
            </div>
        </>
    );
}
