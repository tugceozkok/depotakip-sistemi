// Backend Spring Boot API'siyle konuşan basit fetch tabanlı istemci.
// Backend HTTP Basic Auth kullanıyor (bkz. SecurityConfig), bu yüzden
// her istekte Authorization header'ı elle ekliyoruz.

const API_BASE_URL =
    (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:8082/api/v1';

const AUTH_STORAGE_KEY = 'depotakip_auth';
const USERNAME_STORAGE_KEY = 'depotakip_username';
const IS_ADMIN_STORAGE_KEY = 'depotakip_isadmin';

export class ApiError extends Error {
    status: number;
    fieldErrors?: Record<string, string>;

    constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

// Düz btoa(), Türkçe karakterler (ç, ğ, ı, ö, ş, ü) gibi Latin1 dışındaki
// karakterlerde "characters outside of the Latin1 range" hatasıyla patlıyor
// (kullanıcı adı/şifre Türkçe karakter içerdiğinde giriş sessizce başarısız
// oluyordu). Önce UTF-8 byte'larına çevirip öyle base64'lüyoruz; Spring
// Security de Basic Auth header'ını varsayılan olarak UTF-8 çözdüğü için
// backend tarafında ek bir değişikliğe gerek yok.
function utf8ToBase64(metin: string): string {
    const bayt = new TextEncoder().encode(metin);
    let ikili = '';
    bayt.forEach((b) => { ikili += String.fromCharCode(b); });
    return btoa(ikili);
}

export function setCredentials(username: string, password: string) {
    sessionStorage.setItem(AUTH_STORAGE_KEY, utf8ToBase64(`${username}:${password}`));
    sessionStorage.setItem(USERNAME_STORAGE_KEY, username);
}

export function clearCredentials() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(USERNAME_STORAGE_KEY);
    sessionStorage.removeItem(IS_ADMIN_STORAGE_KEY);
}

export function getStoredUsername(): string | null {
    return sessionStorage.getItem(USERNAME_STORAGE_KEY);
}

export function setStoredIsAdmin(isAdmin: boolean) {
    sessionStorage.setItem(IS_ADMIN_STORAGE_KEY, isAdmin ? '1' : '0');
}

export function getStoredIsAdmin(): boolean {
    return sessionStorage.getItem(IS_ADMIN_STORAGE_KEY) === '1';
}

function getAuthHeader(): string | null {
    const encoded = sessionStorage.getItem(AUTH_STORAGE_KEY);
    return encoded ? `Basic ${encoded}` : null;
}

export function hasStoredCredentials(): boolean {
    return getAuthHeader() !== null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const authHeader = getAuthHeader();

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> | undefined),
    };
    if (authHeader) headers.Authorization = authHeader;

    const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

    const raw = await res.text();
    let data: unknown = undefined;
    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch {
            // Spring Security'nin 401 yanıtı gibi JSON olmayan gövdeler olabilir
            data = undefined;
        }
    }

    if (!res.ok) {
        if (res.status === 401) {
            clearCredentials();
            throw new ApiError('Kullanıcı adı veya şifre hatalı.', res.status);
        }

        if (data && typeof data === 'object') {
            const obj = data as Record<string, string>;
            if ('hata' in obj) {
                throw new ApiError(obj.hata, res.status);
            }
            // GlobalExceptionHandler validasyon hatalarında { alanAdi: mesaj } döner
            throw new ApiError(Object.values(obj).join(' '), res.status, obj);
        }

        throw new ApiError(`İstek başarısız oldu (${res.status})`, res.status);
    }

    return data as T;
}

export const api = {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
    put: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
    delete: <T>(path: string, force?: boolean) =>
        request<T>(force ? `${path}?force=true` : path, { method: 'DELETE' }),
    downloadPost: async (path: string, body?: unknown, fallbackFilename = 'rapor.xlsx') => {
        const authHeader = getAuthHeader();
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        };
        if (authHeader) headers.Authorization = authHeader;

        const res = await fetch(`${API_BASE_URL}${path}`, {
            method: 'POST',
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });

        if (!res.ok) {
            throw new ApiError(`İndirme başarısız oldu (${res.status})`, res.status);
        }

        const blob = await res.blob();
        let filename = fallbackFilename;
        const disposition = res.headers.get('content-disposition');
        if (disposition && disposition.includes('filename=')) {
            const match = disposition.match(/filename="?([^"]+)"?/);
            if (match && match[1]) filename = match[1];
        }

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    },
};
