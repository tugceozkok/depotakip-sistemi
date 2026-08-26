import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import type { TeknikOzellikAlani } from '../types';

// Bir kategoriye ürün ekleme formundan kullanıcı tarafından kalıcı olarak eklenen özel
// teknik özellik alanlarını (şablonda olmayan, örn. "Tip") getirir ve yeni alan ekleme
// imkanı sağlar. Normalizasyon (başlık baş harfi büyük, seçenekler tam büyük harf)
// tamamen backend'de yapılır — burada hiçbir metin dönüşümü yapılmaz.
export function useOzelTeknikOzellikAlanlari(kategoriId: number | null, sadeceAktifler: boolean = true) {
    const [alanlar, setAlanlar] = useState<TeknikOzellikAlani[]>([]);
    const [yukleniyor, setYukleniyor] = useState(false);
    const [hata, setHata] = useState<string | null>(null);

    const yenile = useCallback(() => {
        if (!kategoriId) {
            setAlanlar([]);
            return;
        }
        setYukleniyor(true);
        setHata(null);
        api.get<TeknikOzellikAlani[]>(`/teknik-ozellik-alanlari?kategoriId=${kategoriId}&sadeceAktifler=${sadeceAktifler}`)
            .then(setAlanlar)
            .catch((err) => setHata(err instanceof ApiError ? err.message : 'Özel özellik alanları yüklenemedi.'))
            .finally(() => setYukleniyor(false));
    }, [kategoriId, sadeceAktifler]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- kategori veya filtre değişince listeyi çeker
        yenile();
    }, [yenile]);

    const alanEkle = useCallback(async (alanEtiketi: string, secenekler: string[]): Promise<TeknikOzellikAlani> => {
        if (!kategoriId) throw new Error('Kategori seçilmedi.');
        const yeniAlan = await api.post<TeknikOzellikAlani>('/teknik-ozellik-alanlari/ekle', {
            kategoriId,
            alanEtiketi,
            secenekler,
        });
        setAlanlar((mevcut) => [...mevcut, yeniAlan]);
        return yeniAlan;
    }, [kategoriId]);

    const alanGuncelle = useCallback(async (id: number, alanEtiketi?: string, aktif?: boolean): Promise<TeknikOzellikAlani> => {
        const guncel = await api.put<TeknikOzellikAlani>(`/teknik-ozellik-alanlari/${id}`, { alanEtiketi, aktif });
        yenile();
        return guncel;
    }, [yenile]);

    const alanSil = useCallback(async (id: number): Promise<void> => {
        await api.delete(`/teknik-ozellik-alanlari/${id}`);
        yenile();
    }, [yenile]);

    return { alanlar, yukleniyor, hata, alanEkle, alanGuncelle, alanSil, yenile };
}
