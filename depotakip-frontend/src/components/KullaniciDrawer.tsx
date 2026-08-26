import { useEffect, useState } from 'react';
import { X, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { SystemUserRequest } from '../types';

interface KullaniciDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const ROL_SECENEKLERI = [
    { value: 'ADMIN', label: 'Admin (Tam Yetkili)' },
    { value: 'DEPO', label: 'Depo Görevlisi' },
] as const;

const bosForm = { username: '', password: '', sifreTekrar: '', role: 'DEPO' };

export default function KullaniciDrawer({ isOpen, onClose, onSuccess }: KullaniciDrawerProps) {
    const [form, setForm] = useState(bosForm);
    const [sifreGoster, setSifreGoster] = useState(false);
    const [hata, setHata] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca formu sıfırlar
        setForm(bosForm);
        setSifreGoster(false);
        setHata(null);
    }, [isOpen]);

    const handleClose = () => {
        setForm(bosForm);
        setHata(null);
        onClose();
    };

    const handleSubmit = async () => {
        setHata(null);

        if (!form.username.trim()) {
            setHata('Lütfen kullanıcı adını girin.');
            return;
        }
        if (form.password.length < 6) {
            setHata('Şifre en az 6 karakter olmalıdır.');
            return;
        }
        if (form.password !== form.sifreTekrar) {
            setHata('Şifreler eşleşmiyor.');
            return;
        }

        const request: SystemUserRequest = {
            username: form.username.trim(),
            password: form.password,
            role: form.role,
        };

        setKaydediliyor(true);
        try {
            await api.post('/kullanici/ekle', request);
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Kullanıcı kaydedilemedi.');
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
                className={`fixed inset-y-0 right-0 w-[420px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">Yeni Kullanıcı</h2>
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
                        <label className="text-sm text-gray-600 mb-1">Kullanıcı Adı</label>
                        <input
                            type="text"
                            placeholder="Örn: mehmet.yilmaz"
                            value={form.username}
                            onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Rol</label>
                        <select
                            value={form.role}
                            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        >
                            {ROL_SECENEKLERI.map((r) => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Şifre</label>
                        <div className="relative">
                            <input
                                type={sifreGoster ? 'text' : 'password'}
                                placeholder="En az 6 karakter"
                                value={form.password}
                                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="button"
                                onClick={() => setSifreGoster((s) => !s)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                title={sifreGoster ? 'Şifreyi gizle' : 'Şifreyi göster'}
                            >
                                {sifreGoster ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Şifre (Tekrar)</label>
                        <input
                            type={sifreGoster ? 'text' : 'password'}
                            placeholder="Şifreyi tekrar girin"
                            value={form.sifreTekrar}
                            onChange={(e) => setForm((f) => ({ ...f, sifreTekrar: e.target.value }))}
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
                        {kaydediliyor ? 'Kaydediliyor...' : 'Kullanıcı Oluştur'}
                    </button>
                </div>
            </div>
        </>
    );
}
