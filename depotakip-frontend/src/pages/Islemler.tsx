import { useNavigate } from 'react-router-dom';
import { Plus, ClipboardList } from 'lucide-react';

export default function Islemler() {
    const navigate = useNavigate();

    return (
        <div className="p-8 h-full flex flex-col overflow-y-auto">

            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">İşlemler</h1>
            </div>

            <div className="max-w-3xl space-y-6">

                {/* 1. Demirbaş Ekle */}
                <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-1">
                        <span className="w-6 h-6 flex items-center justify-center rounded-full bg-brand-dark text-white text-xs font-bold shrink-0">1</span>
                        <h2 className="text-base font-bold text-gray-900">Demirbaş Ekle</h2>
                    </div>
                    <p className="text-sm text-gray-500 mb-4 ml-9">
                        Yeni demirbaş veya sarf malzeme tanımlayın.
                    </p>
                    <button
                        onClick={() => navigate('/islemler/cihaz-ekle')}
                        className="ml-9 flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                    >
                        <Plus size={20} />
                        <span>Demirbaş Ekle</span>
                    </button>
                </section>

                {/* 2. Servis Kaydı */}
                <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-1">
                        <span className="w-6 h-6 flex items-center justify-center rounded-full bg-brand-dark text-white text-xs font-bold shrink-0">2</span>
                        <h2 className="text-base font-bold text-gray-900">Servis Kaydı</h2>
                    </div>
                    <p className="text-sm text-gray-500 mb-4 ml-9">
                        Zimmet, iade, bakım, transfer ve servis işlemlerini kaydedin.
                    </p>
                    <button
                        onClick={() => navigate('/islemler/servis-kaydi')}
                        className="ml-9 flex items-center gap-2 bg-brand-dark hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                    >
                        <ClipboardList size={20} />
                        <span>Servis Kaydı Oluştur</span>
                    </button>
                </section>

            </div>

        </div>
    );
}
