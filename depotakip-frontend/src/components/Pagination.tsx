import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Bir sayfada en fazla gösterilecek satır sayısı — tüm liste sayfalarında ortak.
export const SAYFA_BOYUTU = 25;

interface PaginationProps {
    sayfa: number;
    toplamSayfa: number;
    onSayfaDegistir: (sayfa: number) => void;
}

// Çok sayfa varsa hepsini basmak yerine: ilk, son, mevcut sayfanın etrafı ve
// aralarda "..." gösterir. Örn: 1 ... 4 5 6 ... 12
function sayfaListesiOlustur(sayfa: number, toplamSayfa: number): (number | '...')[] {
    const liste: (number | '...')[] = [];
    const pencere = 1;

    for (let i = 1; i <= toplamSayfa; i++) {
        const ucta = i === 1 || i === toplamSayfa;
        const yakinda = Math.abs(i - sayfa) <= pencere;
        if (ucta || yakinda) {
            liste.push(i);
        } else if (liste[liste.length - 1] !== '...') {
            liste.push('...');
        }
    }
    return liste;
}

export default function Pagination({ sayfa, toplamSayfa, onSayfaDegistir }: PaginationProps) {
    const sayfaNumaralari = useMemo(() => sayfaListesiOlustur(sayfa, toplamSayfa), [sayfa, toplamSayfa]);

    if (toplamSayfa <= 1) return null;

    return (
        <div className="flex items-center gap-1">
            <button
                onClick={() => onSayfaDegistir(sayfa - 1)}
                disabled={sayfa <= 1}
                className="p-1.5 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Önceki sayfa"
            >
                <ChevronLeft size={16} />
            </button>

            {sayfaNumaralari.map((s, i) => (
                s === '...' ? (
                    <span key={`ellipsis-${i}`} className="px-1.5 text-gray-400 text-sm select-none">…</span>
                ) : (
                    <button
                        key={s}
                        onClick={() => onSayfaDegistir(s)}
                        className={`min-w-[32px] px-2 py-1 rounded-md text-sm font-medium transition-colors ${
                            s === sayfa
                                ? 'bg-brand-dark text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                        }`}
                    >
                        {s}
                    </button>
                )
            ))}

            <button
                onClick={() => onSayfaDegistir(sayfa + 1)}
                disabled={sayfa >= toplamSayfa}
                className="p-1.5 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Sonraki sayfa"
            >
                <ChevronRight size={16} />
            </button>
        </div>
    );
}
