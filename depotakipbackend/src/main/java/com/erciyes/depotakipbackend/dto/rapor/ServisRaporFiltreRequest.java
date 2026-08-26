package com.erciyes.depotakipbackend.dto.rapor;

import com.erciyes.depotakipbackend.entity.CihazDurumu;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class ServisRaporFiltreRequest {

    private LocalDate baslangicTarihi;
    private LocalDate bitisTarihi;

    // Event-time (Tarihsel snapshot) ilişkisel filtreler
    private Long anaBirimLokasyonId; // Fakülte / Ana Birim
    private Long lokasyonId;         // Alt Birim / Bölüm / Oda
    private Long yapilanIslemId;     // ListeDegeri ID (YAPILAN_ISLEM)
    private Long kategoriId;         // Kategori ID
    private CihazDurumu durum;       // Cihaz Durumu (DEPODA, KULLANIMDA, BAKIMDA, HURDA)
    private Long kondisyonId;        // Kondisyon ListeDegeri ID (DURUM)
    private String kondisyon;        // Kondisyon Metni (Sıfır Alınmış, 2. El vb.)
    private Long personelId;         // Zimmetli Personel ID
    private Long islemYapanId;       // İşlemi Yapan Kullanıcı (SystemUser ID)

    // Arama filtreleri
    private String barkod;           // Cihaz Barkodu
    private String urunAdi;          // Ürün / Model / Marka Adı
}
