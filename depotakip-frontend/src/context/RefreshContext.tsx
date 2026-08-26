import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

// Header'daki "Yeni Cihaz" formu gibi, sayfanın dışından tetiklenen
// kayıtlardan sonra ilgili liste sayfalarının kendini tazelemesi için
// basit bir versiyon sayacı.

interface RefreshContextValue {
    envanterVersion: number;
    triggerEnvanterRefresh: () => void;
}

const RefreshContext = createContext<RefreshContextValue | undefined>(undefined);

export function RefreshProvider({ children }: { children: ReactNode }) {
    const [envanterVersion, setEnvanterVersion] = useState(0);
    const triggerEnvanterRefresh = useCallback(() => setEnvanterVersion((v) => v + 1), []);

    return (
        <RefreshContext.Provider value={{ envanterVersion, triggerEnvanterRefresh }}>
            {children}
        </RefreshContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components -- context + hook birlikte tutuluyor, standart kalıp
export function useRefresh() {
    const ctx = useContext(RefreshContext);
    if (!ctx) throw new Error('useRefresh, RefreshProvider içinde kullanılmalı');
    return ctx;
}
