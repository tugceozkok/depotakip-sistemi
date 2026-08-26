import { LayoutDashboard, Monitor, ArrowRightLeft, Layers, MapPin, Users, Database, LogOut, Package, PackageOpen, PlusCircle, ShieldCheck, BarChart3 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
    const location = useLocation(); // Mevcut URL'i yakalar
    const { username, logout, isAdmin } = useAuth();

    const menuItems = [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Raporlar', path: '/raporlar', icon: BarChart3 },
        { name: 'Demirbaşlar', path: '/envanter', icon: Monitor },
        { name: 'Sarf Malzemeler', path: '/sarf-malzemeler', icon: PackageOpen },
        { name: 'Hareket Geçmişi', path: '/hareketler', icon: ArrowRightLeft },
        { name: 'İşlemler', path: '/islemler', icon: PlusCircle },
        { name: 'Kategoriler', path: '/kategoriler', icon: Layers, adminOnly: true },
        { name: 'Lokasyonlar', path: '/lokasyonlar', icon: MapPin, adminOnly: true },
        { name: 'Ürün Kataloğu', path: '/katalog', icon: Package, adminOnly: true },
        { name: 'Personel', path: '/personel', icon: Users, adminOnly: true },
        { name: 'Kullanıcılar', path: '/kullanicilar', icon: ShieldCheck, adminOnly: true },
    ].filter((item) => !item.adminOnly || isAdmin);

    return (
        <div className="w-64 bg-brand-dark text-slate-300 flex flex-col h-screen shrink-0">
            <div className="flex items-center gap-3 p-6 text-white text-lg font-bold tracking-wide border-b border-slate-700/50">
                <div className="bg-blue-500 text-white p-1.5 rounded-lg shadow-sm shrink-0">
                    <Database size={22} />
                </div>
                Bilgi İşlem Depo
            </div>

            <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                {menuItems.map((item) => {
                    // Tam eşleşme veya bir alt route'ta olmak ("/envanter/BARKOD" gibi) aktif sayılır;
                    // substring kontrolü (`.includes`) "/kategori" gibi bir route "/kategoriler"i de
                    // yanlışlıkla eşleştirebileceği için segment sınırına dikkat edilir.
                    const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex items-center gap-3 px-3 py-3 rounded-md transition-all duration-200 ${
                                isActive
                                    ? 'bg-slate-800 text-white font-medium border-l-4 border-blue-500'
                                    : 'hover:bg-slate-800/50 hover:text-white'
                            }`}
                        >
                            <item.icon size={20} className={isActive ? 'text-blue-500' : 'text-slate-400'} />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-slate-700/50 bg-slate-900/30">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold border-2 border-slate-600 shrink-0">
                        {username?.charAt(0).toUpperCase() ?? '?'}
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                        <span className="text-sm font-semibold text-white truncate">{username ?? 'Bilinmiyor'}</span>
                    </div>
                    <button
                        onClick={logout}
                        title="Çıkış Yap"
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors shrink-0"
                    >
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}