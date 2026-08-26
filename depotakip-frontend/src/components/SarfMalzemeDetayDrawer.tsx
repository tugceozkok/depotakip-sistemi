import { X, PackageOpen } from 'lucide-react';
import { ISLEM_ETIKETLERI } from '../utils/islemTipEtiketleri';
import type { EnvanterHareketi, UrunKatalog } from '../types';

interface SarfMalzemeDetayDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    urun: UrunKatalog | null;
    hareketler: EnvanterHareketi[];
}

export default function SarfMalzemeDetayDrawer({ isOpen, onClose, urun, hareketler }: SarfMalzemeDetayDrawerProps) {
    const teknikOzellikGirdileri = Object.entries(urun?.teknikOzellikler ?? {});

    return (
        <>
            {isOpen && (
                <div className="fixed inset-0 bg-brand-dark/20 backdrop-blur-sm z-40 transition-opacity" onClick={onClose}></div>
            )}

            <div
                className={`fixed inset-y-0 right-0 w-[480px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">{urun?.ad ?? ''}</h2>
                        {urun && (
                            <p className="text-sm text-gray-500 mt-1">
                                {urun.kategori.name}
                                {(urun.marka || urun.model) && ` · ${[urun.marka, urun.model].filter(Boolean).join(' ')}`}
                            </p>
                        )}
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {urun && (
                        <>
                            <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 flex items-center gap-3">
                                <PackageOpen size={22} className="text-purple-500 shrink-0" />
                                <div>
                                    <div className="text-xs text-purple-600 font-medium">Mevcut Stok</div>
                                    <div className="text-2xl font-bold text-purple-900">{urun.stokAdedi ?? 0} adet</div>
                                </div>
                            </div>

                            {teknikOzellikGirdileri.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2 mb-3">Teknik Özellikler</h3>
                                    <dl className="space-y-2">
                                        {teknikOzellikGirdileri.map(([anahtar, deger]) => (
                                            <div key={anahtar} className="flex justify-between text-sm">
                                                <dt className="text-gray-500">{anahtar}</dt>
                                                <dd className="text-gray-800 font-medium">{String(deger)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </div>
                            )}

                            <div>
                                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-2 mb-3">Hareket Geçmişi</h3>
                                {hareketler.length === 0 ? (
                                    <p className="text-sm text-gray-400">Henüz hareket kaydı bulunmuyor.</p>
                                ) : (
                                    <ul className="space-y-2">
                                        {hareketler.map((h) => (
                                            <li key={h.id} className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2.5">
                                                <div className="flex items-center justify-between gap-2 mb-1">
                                                    <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                                                        {ISLEM_ETIKETLERI[h.islemTipi]}
                                                    </span>
                                                    <span className="text-xs text-gray-400 shrink-0">
                                                        {new Date(h.islemTarihi).toLocaleString('tr-TR')}
                                                    </span>
                                                </div>
                                                <div className="text-sm text-gray-700">
                                                    {h.adet ?? '-'} adet
                                                    {h.yeniLokasyon && <span className="text-gray-500"> → {h.yeniLokasyon.name}</span>}
                                                </div>
                                                {h.aciklama && <div className="text-xs text-gray-500 mt-0.5">{h.aciklama}</div>}
                                                {h.islemYapan?.username && <div className="text-xs text-gray-400 mt-1">İşlemi yapan: {h.islemYapan.username}</div>}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
