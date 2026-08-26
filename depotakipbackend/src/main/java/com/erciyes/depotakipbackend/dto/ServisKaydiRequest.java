package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

// Servis Kaydı formunun tek gönderisi — kullanıcı "işlem türü" seçmez, cihazın tüm servis
// alanlarını tek seferde günceller. Servis katmanı, hangi alanların gerçekten değiştiğini
// mevcut cihaz kaydıyla karşılaştırıp otomatik log (ALAN_DEGISTI) üretir.
@Getter
@Setter
public class ServisKaydiRequest {

    @NotBlank(message = "Barkod boş bırakılamaz")
    private String barkod;

    // ---- Loglanan alanlar (değişirse ayrı ayrı ALAN_DEGISTI satırı üretir) ----
    private Long birimId; // Lokasyon (Birim/Altbirim)
    private String mevcutDurum; // CihazDurumu: DEPODA/KULLANIMDA/BAKIMDA/HURDA
    private Long personelId; // Zimmet Sahibi — sadece mevcutDurum=KULLANIMDA iken anlamlı
    private String geldigiYer;

    // ---- Loglanmayan meta veriler (her zaman güncel değer olarak doğrudan yazılır) ----
    private String teknisyenAdi;

    // "Yapılan İşlemler" artık serbest metin olarak girilmez — dropdown'dan (gerekirse "+"
    // ile yeni seçenek eklenerek) çoklu seçilen "YAPILAN_ISLEM" anahtarlı liste_degerleri
    // metinleri, Durum/Bakım Türü'ndeki gibi (bkz. listeDegeriCozumle) değer metniyle
    // gönderilir, ID ile değil. cihaz.yapilanIslemlerNotu (CihazDetay özet metni) bu seçimden
    // otomatik türetilir — bkz. EnvanterHareketiServiceImpl.servisKaydiOlustur.
    private List<String> yapilanIslemler;

    private String genelNot;
    private String ebysEvrakNo;
    private String ebysCevapNo;
    private LocalDate bildirimTarihi;
    private LocalDate baslamaTarihi;
    private LocalDate bitisTarihi;

    // ---- Kullanılan Sarf Malzeme/Parça: gerçek stok düşümü ----
    private List<ParcaKalemi> kullanilanParcalar;

    @Getter
    @Setter
    public static class ParcaKalemi {
        private Long urunKatalogId;
        private Integer adet;
    }
}
