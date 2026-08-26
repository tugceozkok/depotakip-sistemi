package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import java.util.List;
import java.util.Map;

// Cihazın kendi kimlik bilgilerini düzenlemek için kullanılır.
// Kasıtlı olarak durum/lokasyon/zimmetli personel İÇERMEZ: bu alanlar
// yalnızca "Zimmet & İşlem" (hareket) akışı üzerinden, denetim kaydı
// bırakılarak değiştirilebilir.
@Getter
@Setter
public class CihazGuncelleRequest {

    // Bileşen türünde boş bırakılabilir — servis katmanı mevcut barkodu korur/gerekirse üretir.
    private String barkod;

    @NotBlank(message = "Seri numarası boş bırakılamaz")
    private String seriNo;

    @NotNull(message = "Ürün katalog ID boş bırakılamaz")
    private Long urunKatalogId;

    // Bileşen türünde boş bırakılabilir.
    private String tasinirKayitNo;

    private Map<String, Object> bilesenSeriNolari;

    // Barkodu/seri no'su olduğu için kendi başına bir EnvanterKalemi olarak kayıtlı
    // bileşenlerin (RAM, SSD vb.) id'leri — bu cihaza "takılı" olarak işaretlenirler.
    // Gönderilen listede olmayıp önceden bu cihaza takılı olanlar otomatik sökülür (unlink).
    private List<Long> bilesenCihazIdleri;

    // Cihazın fiziksel kondisyonu (Yeni/İyileştirilmiş/Hurda). Durum/lokasyon/zimmetten
    // farklı olarak burada değişebilir — hareket akışına bağımlı değildir.
    private String kondisyon;
}
