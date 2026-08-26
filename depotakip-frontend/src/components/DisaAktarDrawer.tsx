import { useEffect, useState } from 'react';
import { X, FileSpreadsheet, FileText } from 'lucide-react';

export interface DisaAktarSutunu {
    key: string;
    label: string;
}

interface DisaAktarDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    baslik: string;
    sutunlar: DisaAktarSutunu[];
    kayitSayisi: number;
    // format seçimine göre çağıran taraf (Excel'i CSV yardımcı fonksiyonuyla, PDF'i
    // utils/pdfExport ile) gerçek dosyayı üretir — bu bileşen sadece sütun/format seçimini yönetir.
    onDisaAktar: (seciliSutunAnahtarlari: string[], format: 'excel' | 'pdf') => void;
}

// Envanter/Hareket Geçmişi gibi filtrelenebilir listelerde "Dışa Aktar" öncesi hangi
// sütunların indirileceğini seçmek için ortak drawer. Ekrandaki mevcut filtreler zaten
// uygulanmış satır kümesi üzerinden çalışır — burada sadece SÜTUN seçilir.
export default function DisaAktarDrawer({ isOpen, onClose, baslik, sutunlar, kayitSayisi, onDisaAktar }: DisaAktarDrawerProps) {
    const [seciliAnahtarlar, setSeciliAnahtarlar] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (!isOpen) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- drawer açılınca tüm sütunlar varsayılan seçili gelir
        setSeciliAnahtarlar(new Set(sutunlar.map((s) => s.key)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const hepsiSecili = seciliAnahtarlar.size === sutunlar.length;

    const sutunuDegistir = (key: string) => {
        setSeciliAnahtarlar((mevcut) => {
            const yeni = new Set(mevcut);
            if (yeni.has(key)) yeni.delete(key);
            else yeni.add(key);
            return yeni;
        });
    };

    const tumunuSecToggle = () => {
        setSeciliAnahtarlar(hepsiSecili ? new Set() : new Set(sutunlar.map((s) => s.key)));
    };

    const handleClose = () => onClose();

    const aktar = (format: 'excel' | 'pdf') => {
        const siraliSecililer = sutunlar.filter((s) => seciliAnahtarlar.has(s.key)).map((s) => s.key);
        onDisaAktar(siraliSecililer, format);
        handleClose();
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
                className={`fixed inset-y-0 right-0 w-[420px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Dışa Aktar</h2>
                        <p className="text-xs text-gray-500 mt-0.5">{baslik} — {kayitSayisi} kayıt</p>
                    </div>
                    <button onClick={handleClose} className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Sütunlar</h3>
                        <button onClick={tumunuSecToggle} className="text-xs font-medium text-blue-600 hover:text-blue-700">
                            {hepsiSecili ? 'Tümünü Kaldır' : 'Tümünü Seç'}
                        </button>
                    </div>

                    <div className="space-y-1">
                        {sutunlar.map((s) => (
                            <label
                                key={s.key}
                                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                            >
                                <input
                                    type="checkbox"
                                    checked={seciliAnahtarlar.has(s.key)}
                                    onChange={() => sutunuDegistir(s.key)}
                                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm text-gray-700">{s.label}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 bg-gray-50 flex flex-col gap-3">
                    <button
                        onClick={() => aktar('excel')}
                        disabled={seciliAnahtarlar.size === 0}
                        className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                    >
                        <FileSpreadsheet size={18} />
                        Excel İndir
                    </button>
                    <button
                        onClick={() => aktar('pdf')}
                        disabled={seciliAnahtarlar.size === 0}
                        className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                    >
                        <FileText size={18} />
                        PDF İndir
                    </button>
                    <button onClick={handleClose} className="text-sm text-gray-500 hover:text-gray-700 py-1">
                        İptal
                    </button>
                </div>
            </div>
        </>
    );
}
