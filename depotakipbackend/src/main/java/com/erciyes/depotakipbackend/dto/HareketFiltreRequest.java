package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

// Hareket Geçmişi (Loglar) ekranının hem normal listelemesinde hem de dışa aktarımında
// (bkz. HareketExportRequest) kullanılan ortak filtre alanları. Tüm alanlar opsiyoneldir —
// boş bırakılan alan filtrelemeye dahil edilmez (bkz. EnvanterHareketiSpecifications).
@Getter
@Setter
public class HareketFiltreRequest {

    private LocalDate baslangicTarihi;
    private LocalDate bitisTarihi;

    // Barkoda göre serbest metin arama (kısmi eşleşme)
    private String barkod;

    // Eski veya yeni lokasyon (Birim/Altbirim) olarak eşleşeni getirir
    private Long lokasyonId;

    // Eski veya yeni zimmet sahibi (Personel) olarak eşleşeni getirir
    private Long personelId;

    // İşlemi yapan sistem kullanıcısı
    private Long islemYapanId;

    // Cihazın/sarf malzemenin kategorisi
    private Long kategoriId;

    // Serviste "yapılan işlem" olarak seçilen liste_degerleri kayıtları (ör. Format Atma,
    // Güncelleme) — kullanıcının bahsettiği "işlem türü" filtresi bu alandır (bkz. EnvanterHareketi.
    // yapilanIslemDegerleri). Eski IslemTipi enum'ı (ZIMMETLEME/IADE/...) artık yeni kayıt
    // üretmediği ve tek depoda anlamlı bir ayrım sağlamadığı için kasıtlı olarak filtrelenmiyor.
    private List<Long> yapilanIslemDegerleriIds;
}
