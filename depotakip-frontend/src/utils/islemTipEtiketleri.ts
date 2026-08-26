import type { CihazDurumu, IslemTipi } from '../types';

// Hareketler/Dashboard/CihazDetay/SarfMalzemeDetayDrawer'ın ortak kullandığı İşlem Türü
// etiketleri. ALAN_DEGISTI satırları bu etiketi kullanmaz — kendi alanAdi/eskiDegerMetin/
// yeniDegerMetin'inden dinamik gösterilir; burada sadece Record<IslemTipi, string> tipini
// tamamlamak için bir değeri var.
export const ISLEM_ETIKETLERI: Record<IslemTipi, string> = {
    ZIMMETLEME: 'Personele Zimmet',
    IADE: 'Depoya İade',
    YER_DEGISIMI: 'Yer Değişimi (Transfer)',
    TAMIRE_GONDERME: 'Arıza / Bakıma Gönder',
    HURDAYA_AYIRMA: 'Hurdaya Ayır',
    HURDADAN_GERI_ALMA: 'Hurdadan Geri Al',
    SARF_MALZEME_GONDERIMI: 'Sarf Malzeme Gönderimi',
    STOK_GIRISI: 'Sarf Malzeme Stok Girişi',
    SARF_MALZEME_KULLANIMI: 'Sarf Malzeme Kullanımı',
    BILGI_GUNCELLEME: 'Bilgi Güncellemesi',
    KAYIT_OLUSTURULDU: 'Kayıt Oluşturuldu',
    ALAN_DEGISTI: 'Alan Değişikliği',
};

// KULLANIMDA "Zimmetli" olarak gösterilir (backend EnvanterHareketiServiceImpl'deki
// DURUM_ETIKETLERI ile birebir aynı olmalı — log satırları bu etiketleri kullanıyor).
export const DURUM_ETIKETLERI: Record<CihazDurumu, string> = {
    DEPODA: 'Depoda',
    KULLANIMDA: 'Zimmetli',
    BAKIMDA: 'Bakımda',
    HURDA: 'Hurda',
};

export const DURUM_RENKLERI: Record<CihazDurumu, string> = {
    DEPODA: 'bg-amber-100 text-amber-700',
    KULLANIMDA: 'bg-emerald-100 text-emerald-700',
    BAKIMDA: 'bg-orange-100 text-orange-700',
    HURDA: 'bg-gray-200 text-gray-600',
};

// ALAN_DEGISTI satırlarında backend, değişen alanın adını (Servis Kaydı formundaki <label>
// metniyle birebir) alanAdi olarak gönderiyor — "Mevcut Durum", "Zimmet Sahibi" gibi. Bunlar
// form etiketi olarak doğrudur ama log rozetinde ("Mevcut Durum: Depoda → Zimmetli" gibi)
// bir eylemi değil bir alan ismini bildiriyor gibi okunuyor. Burada eylem bildiren bir
// karşılığı varsa onu, yoksa (bilinmeyen/ileride eklenecek alanlar için) ham alanAdi'nı
// gösteririz — hiçbir bilgi kaybolmaz.
const ALAN_ADI_ETIKETLERI: Record<string, string> = {
    'Mevcut Durum': 'Durum Güncellendi',
    'Zimmet Sahibi': 'Zimmetleme Değişti',
    'Birim / Altbirim': 'Lokasyon Değişti',
    'Geldiği Yer': 'Geldiği Yer Girildi',
};

export function alanDegisikligiEtiketi(alanAdi: string | null | undefined): string {
    if (!alanAdi) return 'Alan Değişikliği';
    return ALAN_ADI_ETIKETLERI[alanAdi] ?? alanAdi;
}
