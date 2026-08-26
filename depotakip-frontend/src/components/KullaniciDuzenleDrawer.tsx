import { useEffect, useState } from 'react';
import { X, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { SystemUser, SystemUserGuncelleRequest } from '../types';

interface KullaniciDuzenleDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    kullanici: SystemUser | null;
    // Kendi rolünü değiştiremesin diye — backend de aynı kuralı uyguluyor, burada sadece
    // kullanıcıyı önceden bilgilendirip alanı devre dışı bırakıyoruz.
    kendisiMi: boolean;
}

const ROL_SECENEKLERI = [
    { value: 'ADMIN', label: 'Admin (Tam Yetkili)' },
    { value: 'DEPO', label: 'Depo Görevlisi' },
] as const;

export default function KullaniciDuzenleDrawer({ isOpen, onClose, onSuccess, kullanici, kendisiMi }: KullaniciDuzenleDrawerProps) {
    const [role, setRole] = useState('DEPO');
    const [aktif, setAktif] = useState(true);
    const [yeniSifre, setYeniSifre] = useState('');
    const [sifreTekrar, setSifreTekrar] = useState('');
    const [sifreGoster, setSifreGoster] = useState(false);
    const [hata, setHata] = useState<string | null>(null);
    const [kaydediliyor, setKaydediliyor] = useState(false);

    useEffect(() => {
        if (!isOpen || !kullanici) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- çekmece açılınca formu doldurur/sıfırlar
        setRole(kullanici.role);
        setAktif(kullanici.aktif !== false);
        setYeniSifre('');
        setSifreTekrar('');
        setSifreGoster(false);
        setHata(null);
    }, [isOpen, kullanici]);

    const handleClose = () => {
        setHata(null);
        onClose();
    };

    const handleSubmit = async () => {
        if (!kullanici) return;
        setHata(null);

        if (yeniSifre && yeniSifre.length < 6) {
            setHata('Şifre en az 6 karakter olmalıdır.');
            return;
        }
        if (yeniSifre && yeniSifre !== sifreTekrar) {
            setHata('Şifreler eşleşmiyor.');
            return;
        }

        const rolDegisti = !kendisiMi && role !== kullanici.role;
        const aktifDegisti = !kendisiMi && (kullanici.aktif !== false) !== aktif;
        if (!rolDegisti && !aktifDegisti && !yeniSifre) {
            setHata('Değiştirecek bir şey girmediniz.');
            return;
        }

        const request: SystemUserGuncelleRequest = {
            ...(rolDegisti ? { role } : {}),
            ...(aktifDegisti ? { aktif } : {}),
            ...(yeniSifre ? { password: yeniSifre } : {}),
        };

        setKaydediliyor(true);
        try {
            await api.put(`/kullanici/${kullanici.id}`, request);
            onSuccess();
            handleClose();
        } catch (err) {
            setHata(err instanceof ApiError ? err.message : 'Kullanıcı güncellenemedi.');
        } finally {
            setKaydediliyor(false);
        }
    };

    if (!kullanici) return null;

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
                    <h2 className="text-xl font-bold text-gray-900">{kullanici.username} — Düzenle</h2>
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
                        <label className="text-sm text-gray-600 mb-1">Rol</label>
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            disabled={kendisiMi}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-gray-100 disabled:text-gray-500"
                        >
                            {ROL_SECENEKLERI.map((r) => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                        </select>
                        {kendisiMi && (
                            <p className="text-xs text-gray-400 mt-1">
                                Kendi hesabınızın rolünü veya aktiflik durumunu değiştiremezsiniz.
                            </p>
                        )}
                    </div>

                    {!kendisiMi && (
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

                    <div className="flex flex-col">
                        <label className="text-sm text-gray-600 mb-1">Yeni Şifre (İsteğe bağlı)</label>
                        <div className="relative">
                            <input
                                type={sifreGoster ? 'text' : 'password'}
                                placeholder="Boş bırakılırsa şifre değişmez"
                                value={yeniSifre}
                                onChange={(e) => setYeniSifre(e.target.value)}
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

                    {yeniSifre && (
                        <div className="flex flex-col">
                            <label className="text-sm text-gray-600 mb-1">Yeni Şifre (Tekrar)</label>
                            <input
                                type={sifreGoster ? 'text' : 'password'}
                                placeholder="Şifreyi tekrar girin"
                                value={sifreTekrar}
                                onChange={(e) => setSifreTekrar(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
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
