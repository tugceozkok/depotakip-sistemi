package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;
import java.util.Map;

@Getter
@Setter
public class UrunKatalogRequest {
    private String ad;
    private String marka;
    private String model;
    private Long kategoriId;

    // JSONB alanına denk gelen esnek özellikler haritası
    private Map<String, Object> teknikOzellikler;

    // Sadece SARF_MALZEME kategorisindeki ürünlerde kullanılır
    private Integer stokAdedi;

    // Opsiyonel: ilk kayıt sırasında "nereye girdi" notu — lokasyon bazlı ayrı stok
    // TUTULMAZ, sadece "Kayıt Oluşturuldu" hareketinde bilgi amaçlı kaydedilir.
    private Long baslangicLokasyonId;
}