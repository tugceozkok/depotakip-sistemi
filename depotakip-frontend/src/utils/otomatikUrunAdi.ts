import { KATEGORI_OZELLIK_SABLONU } from './teknikOzellikSemasi';
import type { OzellikSatiri } from './modelForm';

// Ürün adının serbest metinle girilmesi aynı ürünün farklı isimlerle (örn "HDMI Kablo",
// "kablo", "hdmı") birden fazla katalog satırına bölünmesine yol açıyordu — stok takibini
// bozuyordu. Bunun yerine ad, deterministik olarak üretilir: marka/model girildiyse temel
// olarak onlar kullanılır (örn "Dell Latitude 5430"), girilmediyse kategori adına düşülür
// (örn "HDMI Kablo") — her iki durumda da şablondaki "isimdeGoster" alanlarının değerleri
// parantez içinde eklenir (örn "HDMI Kablo (1.5m)", "Kingston (16GB, DDR4)").
export function otomatikUrunAdiUret(
    kategoriAdi: string | undefined,
    ozellikler: OzellikSatiri[],
    marka?: string,
    model?: string,
): string {
    if (!kategoriAdi) return '';

    const sablon = KATEGORI_OZELLIK_SABLONU[kategoriAdi] ?? [];
    const degerler = sablon
        .filter((alan) => alan.isimdeGoster)
        .map((alan) => ozellikler.find((o) => o.anahtar === alan.key)?.deger?.trim())
        .filter((deger): deger is string => Boolean(deger));

    const markaModel = [marka?.trim(), model?.trim()].filter(Boolean).join(' ');
    const temel = markaModel || kategoriAdi;

    return degerler.length > 0 ? `${temel} (${degerler.join(', ')})` : temel;
}
