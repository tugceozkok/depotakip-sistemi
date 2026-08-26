// ModelVeTeknikOzellikFormu bileşeninin paylaştığı form tipleri/varsayılanları — ayrı dosyada,
// bileşen dosyası sadece React component export etsin diye (react-refresh/only-export-components).

export interface ModelTemelForm {
    ad: string;
    marka: string;
    model: string;
    stokAdedi: string; // sadece sarf malzeme kategorisinde kullanılır
}

export interface OzellikSatiri {
    anahtar: string;
    deger: string;
}

export const bosModelForm: ModelTemelForm = { ad: '', marka: '', model: '', stokAdedi: '' };
