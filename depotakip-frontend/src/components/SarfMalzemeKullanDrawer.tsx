import { useEffect, useState } from 'react';
import { X, AlertCircle, PackageMinus } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { SarfMalzemeKullanRequest, UrunKatalog } from '../types';

interface SarfMalzemeKullanDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    urun: UrunKatalog | null;
    onSuccess: () => void;
}

// StokGirisiDrawer'ın tersi yönü: doğrudan tüketim/kullanım. Hedef lokasyon yok
// (SARF_MALZEME_GONDERIMI'den farkı budur), sadece kullanılan adet stoktan düşer.
export default function SarfMalzemeKullanDrawer({ isOpen, onClose, urun, onSuccess }: SarfMalzemeKullanDrawerProps) {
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

        // Çekmece açıldığından beri (başka bir sekmede/kullanıcıda) stok değişmiş olabilir —
        // gönderimden hemen önce güncel stoğu tazeleyip ona göre kontrol ederiz. Bu, yarış
        // durumunu tamamen ortadan kaldırmaz (asıl garanti backend'de olmalı) ama bayat
        // veriyle negatif stoğa düşme riskini önemli ölçüde azaltır.
        let guncelStok = mevcutStok;
        try {
            const kataloglar = await api.get<UrunKatalog[]>('/katalog/liste');
            guncelStok = kataloglar.find((u) => u.id === urun.id)?.stokAdedi ?? mevcutStok;
        } catch {
            // Tazeleme başarısız olursa elimizdeki (muhtemelen bayat) değerle devam edilir.
        }

        if (adetSayi > guncelStok) {
            setHata(`Yetersiz stok! Mevcut stok: ${guncelStok}`);
            return;
        }

        const request: SarfMalzemeKullanRequest = {
            urunKatalogId: urun.id,
            adet: adetSayi,
            ...(aciklama.trim() ? { aciklama: aciklama.trim() } : {}),
        };

        setKaydediliyor(true);
        try {
            await api.post('/hareket/sarf-malzeme-kullan', request);
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Kullanım kaydedilemedi.');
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
                    <h2 className="text-xl font-bold text-gray-900">Sarf Malzeme Kullan</h2>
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
                        <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 flex items-center gap-3">
                            <PackageMinus size={20} className="text-amber-600 shrink-0" />
                            <div>
                                <div className="font-semibold text-amber-900">{urun.ad}</div>
                                {(urun.marka || urun.model) && (
                                    <div className="text-xs text-amber-700">{[urun.marka, urun.model].filter(Boolean).join(' ')}</div>
                                )}
                                <div className="text-xs text-amber-700">Mevcut stok: {mevcutStok} adet</div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Kullanılan Adet</label>
                        <input
                            type="number"
                            min={1}
                            max={mevcutStok}
                            value={adet}
                            onChange={(e) => setAdet(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Açıklama (İsteğe bağlı)</label>
                        <input
                            type="text"
                            placeholder="Örn: Sınıf projeksiyon kurulumunda kullanıldı"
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
                        disabled={kaydediliyor || mevcutStok === 0}
                        className="flex-1 bg-brand-dark hover:bg-slate-800 disabled:opacity-60 text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                    >
                        {kaydediliyor ? 'Kaydediliyor...' : 'Kullanıldı Olarak İşaretle'}
                    </button>
                </div>
            </div>
        </>
    );
}
