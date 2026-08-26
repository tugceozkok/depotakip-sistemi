import { createContext, useContext, useState, type ReactNode } from 'react';
import {
    api,
    setCredentials,
    clearCredentials,
    getStoredUsername,
    hasStoredCredentials,
    setStoredIsAdmin,
    getStoredIsAdmin,
} from '../lib/api';

interface AuthContextValue {
    username: string | null;
    isAuthenticated: boolean;
    isAdmin: boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [username, setUsername] = useState<string | null>(
        hasStoredCredentials() ? getStoredUsername() : null,
    );
    const [isAdmin, setIsAdmin] = useState<boolean>(hasStoredCredentials() ? getStoredIsAdmin() : false);

    const login = async (usernameInput: string, password: string) => {
        setCredentials(usernameInput, password);
        try {
            // Kimlik doğrulama ve kullanıcı bilgileri /auth/me üzerinden tek istekte alınır
            const me = await api.get<{ id: number; username: string; role: string; aktif: boolean }>('/auth/me');
            setUsername(me.username);
            const admin = me.role === 'ADMIN';
            setStoredIsAdmin(admin);
            setIsAdmin(admin);
        } catch (err) {
            clearCredentials();
            throw err;
        }
    };

    const logout = () => {
        clearCredentials();
        setUsername(null);
        setIsAdmin(false);
    };

    return (
        <AuthContext.Provider value={{ username, isAuthenticated: !!username, isAdmin, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components -- context + hook birlikte tutuluyor, standart kalıp
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
    return ctx;
}
