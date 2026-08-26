import type { KategoriTipi } from '../types';

// Kategoriler sayfasındaki "Davranış Tipi" seçicisi ile Cihaz Ekle akışındaki
// "Tür" seçicisinin ortak kullandığı etiketler — tek yerden yönetilsin diye.
export const KATEGORI_TIPI_ETIKETLERI: Record<KategoriTipi, string> = {
    IZLENEBILIR_CIHAZ: 'Demirbaş',
    BILESEN: 'Bileşen',
    SARF_MALZEME: 'Sarf Malzeme',
};
