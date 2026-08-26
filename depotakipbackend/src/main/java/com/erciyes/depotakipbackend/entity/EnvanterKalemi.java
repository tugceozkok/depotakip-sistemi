package com.erciyes.depotakipbackend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDate;
import java.util.Map;

@Entity
@Table(name = "envanter_kalemi")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class EnvanterKalemi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Barkodlu demirbaşların takibi için.
    @Column(unique = true, nullable = false)
    private String barkod;

    @Column(name = "seri_no")
    private String seriNo;

    // Kamuya özel taşınır kayıt numarası
    @Column(name = "tasinir_kayit_no", unique = true)
    private String tasinirKayitNo;

    // Kasa içindeki spesifik parçaların (RAM, SSD) seri numaraları
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "bilesen_seri_nolari", columnDefinition = "jsonb")
    private Map<String, Object> bilesenSeriNolari;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "urun_katalog_id", nullable = false)
    private UrunKatalog urunKatalog;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lokasyon_id")
    private Location lokasyon;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "zimmetli_personel_id")
    private Personel zimmetliPersonel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CihazDurumu durum;

    // Cihazın fiziksel kondisyonu — "durum"dan (nerede/kimde) bağımsız bir boyut.
    // Arayüzde "Durum" olarak gösterilir. Sabit enum değil, "DURUM" anahtarlı liste_degerleri
    // kaydına gerçek FK (kullanıcı arayüzden "+" ile yeni değer ekleyebilsin diye enum değil) —
    // 3NF gereği serbest metin yerine referans tutulur. JSON'da geriye dönük uyumluluk için
    // aşağıdaki getKondisyon() ile düz metin olarak dışa veriliyor.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "durum_liste_degeri_id")
    @JsonIgnore
    private ListeDegeri durumDegeri;

    @Transient
    public String getKondisyon() {
        return durumDegeri != null ? durumDegeri.getDeger() : null;
    }

    // Bu cihaz kendisi bir bileşense (RAM, SSD, Ekran Kartı vb. - barkodlu/seri nolu
    // ve bu yüzden kendi başına bir EnvanterKalemi olarak kayıtlıysa), şu an hangi
    // cihazın içine takılı olduğunu tutar. Kasa/sunucu gibi "ana" cihazlarda null kalır.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "takildigi_cihaz_id")
    private EnvanterKalemi takildigiCihaz;

    // ---- Servis Kaydı meta verileri ----
    // Bu alanlar Servis Kaydı formunda güncellenir ama LOGLANMAZ (değişiklikleri
    // envanter_hareketleri'ne satır olarak düşmez) — her zaman "en güncel değer"i
    // tutan, tekrar tekrar üzerine yazılabilen serbest notlar/meta veridir. Loglanan
    // alanlar (Mevcut Durum, Zimmet Sahibi, Birim/Altbirim) zaten yukarıda mevcut.
    @Column(name = "teknisyen_adi")
    private String teknisyenAdi;

    @Column(name = "yapilan_islemler_notu", length = 1000)
    private String yapilanIslemlerNotu;

    @Column(name = "genel_not", length = 1000)
    private String genelNot;

    @Column(name = "ebys_evrak_no")
    private String ebysEvrakNo;

    @Column(name = "ebys_cevap_no")
    private String ebysCevapNo;

    // "Geldiği Yer" — Birim/Altbirim'den (lokasyon FK) farklı olarak, cihazın bu
    // servise hangi birimden/kimden geldiğine dair serbest metin not.
    @Column(name = "geldigi_yer")
    private String geldigiYer;

    @Column(name = "bildirim_tarihi")
    private LocalDate bildirimTarihi;

    @Column(name = "baslama_tarihi")
    private LocalDate baslamaTarihi;

    @Column(name = "bitis_tarihi")
    private LocalDate bitisTarihi;
}