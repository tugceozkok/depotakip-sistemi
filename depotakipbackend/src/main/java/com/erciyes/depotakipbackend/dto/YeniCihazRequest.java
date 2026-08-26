package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import java.util.List;
import java.util.Map;

@Getter
@Setter
public class YeniCihazRequest {

    // Bileşen (RAM/SSD vb.) türünde boş bırakılabilir — servis katmanı otomatik barkod üretir.
    // İzlenebilir Cihaz türünde zorunludur (servis katmanında ayrıca kontrol edilir).
    private String barkod;

    @NotBlank(message = "Seri numarası boş bırakılamaz")
    private String seriNo;

    @NotNull(message = "Ürün katalog ID boş bırakılamaz")
    private Long urunKatalogId;

    @NotNull(message = "Lokasyon ID boş bırakılamaz")
    private Long lokasyonId;

    // Bileşen türünde boş bırakılabilir. İzlenebilir Cihaz türünde zorunludur
    // (servis katmanında ayrıca kontrol edilir).
    private String tasinirKayitNo;

    private Map<String, Object> bilesenSeriNolari;

    // Barkodu/seri no'su olduğu için kendi başına bir EnvanterKalemi olarak kayıtlı
    // bileşenlerin (RAM, SSD vb.) id'leri — bu cihaza "takılı" olarak işaretlenirler.
    private List<Long> bilesenCihazIdleri;

    // Cihazın fiziksel kondisyonu (Yeni/İyileştirilmiş/Hurda). Boş bırakılırsa YENI varsayılır.
    private String kondisyon;
}