import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import type { ListeDegeri } from '../types';

// "Durum", "Bakım Türü", "Yapılan İşlemler" ve kategorilerin teknik özellik
// seçenekleri gibi genişletilebilir listeleri getirir ve yeni değer ekleme
// imkanı sağlar. listeAnahtari teknik özellik alanları için "{kategoriId}:{alanAnahtari}"
// biçiminde geçilir (bkz. utils/teknikOzellikSemasi.ts).
export function useListeDegerleri(listeAnahtari: string | null, sadeceAktifler: boolean = true) {
    const [degerler, setDegerler] = useState<ListeDegeri[]>([]);
    const [yukleniyor, setYukleniyor] = useState(false);
    const [hata, setHata] = useState<string | null>(null);

    const yenile = useCallback(() => {
        if (!listeAnahtari) {
            setDegerler([]);
            return;
        }
        setYukleniyor(true);
        setHata(null);
        api.get<ListeDegeri[]>(`/liste-degerleri?anahtar=${encodeURIComponent(listeAnahtari)}&sadeceAktifler=${sadeceAktifler}`)
            .then(setDegerler)
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Liste yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    }, [listeAnahtari, sadeceAktifler]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- listeAnahtari veya filtre değişince listeyi çeker
        yenile();
    }, [yenile]);

    const ekle = useCallback(async (deger: string): Promise<string> => {
        if (!listeAnahtari) throw new Error('Liste anahtarı belirtilmedi.');
        const yeniDeger = await api.post<ListeDegeri>('/liste-degerleri/ekle', { listeAnahtari, deger });
        setDegerler((mevcut) => {
            const index = mevcut.findIndex(d => d.id === yeniDeger.id);
            if (index >= 0) {
                const kopya = [...mevcut];
                kopya[index] = yeniDeger;
                return kopya;
            }
            return [...mevcut, yeniDeger];
        });
        return yeniDeger.deger;
    }, [listeAnahtari]);

    const guncelle = useCallback(async (id: number, deger: string, aktif?: boolean): Promise<ListeDegeri> => {
        const guncellenen = await api.put<ListeDegeri>(`/liste-degerleri/${id}`, { deger, aktif });
        yenile();
        return guncellenen;
    }, [yenile]);

    const sil = useCallback(async (id: number): Promise<void> => {
        await api.delete(`/liste-degerleri/${id}`);
        yenile();
    }, [yenile]);

    return { degerler, yukleniyor, hata, ekle, guncelle, sil, yenile };
}
