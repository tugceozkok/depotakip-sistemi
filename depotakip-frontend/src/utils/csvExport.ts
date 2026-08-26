// "Dışa Aktar"/"Excel'e Aktar" butonları için ortak CSV indirme yardımcısı.
// Excel'in Türkçe karakterleri (ç, ğ, ı, ö, ş, ü) doğru göstermesi için dosyanın başına
// UTF-8 BOM eklenir — bu olmadan Excel dosyayı Latin1 sanıp Türkçe karakterleri bozuyor.
export function disaAktarCsv(dosyaAdi: string, basliklar: string[], satirlar: (string | number | null | undefined)[][]): void {
    const hucreyiKacisla = (deger: string | number | null | undefined): string => {
        const metin = deger == null ? '' : String(deger);
        // Virgül, tırnak veya satır sonu içeren hücreler CSV kuralına göre tırnak içine alınır.
        if (/[",\n]/.test(metin)) return `"${metin.replace(/"/g, '""')}"`;
        return metin;
    };

    const satirMetinleri = [basliklar, ...satirlar].map((satir) => satir.map(hucreyiKacisla).join(','));
    const icerik = '﻿' + satirMetinleri.join('\r\n');

    const blob = new Blob([icerik], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = dosyaAdi;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
