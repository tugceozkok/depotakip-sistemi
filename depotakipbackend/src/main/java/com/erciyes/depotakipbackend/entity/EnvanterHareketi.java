package com.erciyes.depotakipbackend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Entity
@Table(name = "envanter_hareketleri")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class EnvanterHareketi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Sarf malzeme gönderim hareketlerinde null kalır (bkz. urunKatalog/adet alanları)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "envanter_kalemi_id")
    private EnvanterKalemi envanterKalemi;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private IslemTipi islemTipi;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "eski_lokasyon_id")
    private Location eskiLokasyon;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "yeni_lokasyon_id")
    private Location yeniLokasyon;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "eski_personel_id")
    private Personel eskiPersonel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "yeni_personel_id")
    private Personel yeniPersonel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "islem_yapan_kullanici_id", nullable = false)
    private SystemUser islemYapan;

    @Column(nullable = false)
    private LocalDateTime islemTarihi = LocalDateTime.now();

    // Resmi Evrak Numaraları
    @Column(name = "ebys_no")
    private String ebysNo;

    @Column(name = "ebys_cevap_no")
    private String ebysCevapNo;

    // Excel'deki 'Yapılan İşlemler-1' sütununa karşılık gelen detaylı işlem açıklaması
    // (arayüzde "Yapılan İşlemler" olarak gösteriliyor; kolon adı geriye dönük uyumluluk için değiştirilmedi)
    @Column(name = "islem_aciklamasi", length = 500)
    private String islemAciklamasi;

    // Genel notlar için
    private String aciklama;

    // Sadece TAMIRE_GONDERME işleminde dolu — servis kaydının alt türü. Sabit enum değil,
    // "BAKIM_TURU" anahtarlı liste_degerleri kaydına gerçek FK (3NF) — "+" ile genişletilebilir.
    // JSON'da geriye dönük uyumluluk için getBakimTuru() ile düz metin olarak dışa veriliyor.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bakim_turu_liste_degeri_id")
    @JsonIgnore
    private ListeDegeri bakimTuruDegeri;

    @Transient
    public String getBakimTuru() {
        return bakimTuruDegeri != null ? bakimTuruDegeri.getDeger() : null;
    }

    // Sadece HURDAYA_AYIRMA işleminde dolu
    @Column(name = "hurda_sebebi")
    private String hurdaSebebi;

    // Bu serviste yapılan spesifik işlemler — "YAPILAN_ISLEM" anahtarlı liste_degerleri
    // kayıtlarına gerçek FK'lerle çoklu seçim (3NF), "+" ile genişletilebilir. Tüm işlem
    // türlerinde kullanılabilir. JSON'da getYapilanIslemler() ile düz metin seti olarak dışa veriliyor.
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "envanter_hareketi_yapilan_islemler",
            joinColumns = @JoinColumn(name = "hareket_id"),
            inverseJoinColumns = @JoinColumn(name = "liste_degeri_id")
    )
    @JsonIgnore
    private Set<ListeDegeri> yapilanIslemDegerleri = new HashSet<>();

    @Transient
    public Set<String> getYapilanIslemler() {
        return yapilanIslemDegerleri.stream().map(ListeDegeri::getDeger).collect(Collectors.toSet());
    }

    // Cihazın bu işlem öncesi hangi birimden/lokasyondan geldiği (serbest metin)
    @Column(name = "geldigi_yer")
    private String geldigiYer;

    // Eski (İşlem Türü seçimli) akıştan kalma alan — artık yeni ALAN_DEGISTI satırlarında
    // hesaplanmıyor (bkz. Dashboard'daki "Sık Arızalanan Cihazlar": artık Mevcut Durum
    // alanının kaç kez "Bakımda"ya geçtiği sayılarak, bu alana bağımlı olmadan hesaplanıyor).
    // Sadece geçmiş (tarihsel) kayıtlarda anlamlı değer taşır.
    @Column(name = "tekrar_sayisi", columnDefinition = "integer default 1")
    private Integer tekrarSayisi = 1;

    // Cihazı fiilen teslim eden kişi, zimmet sahibiyle aynı olmayabilir
    // (ör. adına başka biri getirebilir). Sadece kayıt/not amaçlıdır;
    // zimmet durum makinesini (eskiPersonel/yeniPersonel) etkilemez.
    @Column(name = "teslim_eden_ad_soyad")
    private String teslimEdenAdSoyad;

    @Column(name = "teslim_eden_telefon")
    private String teslimEdenTelefon;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teslim_eden_bolum_id")
    private Location teslimEdenBolumu;

    // Sarf malzeme gönderim hareketlerinde dolu olur (envanterKalemi null kalır)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "urun_katalog_id")
    private UrunKatalog urunKatalog;

    @Column(name = "adet")
    private Integer adet;

    // ---- ALAN_DEGISTI satırları için ----
    // Servis Kaydı formunda kullanıcı işlem türü seçmez; kaydedince sistem hangi alanın
    // değiştiğini kendi tespit eder ve HER değişen alan için ayrı bir satır (bu üçlüyle)
    // üretir. "eski/yeni deger" burada bilinçli olarak formatlanmış METİN olarak tutuluyor
    // (ör. personel adı-soyadı, lokasyon adı) — bu bir denetim/audit-log kaydı olduğu için
    // o anki görüntüyü donduran bir "snapshot" olması amaçlanıyor, canlı bir ilişki değil.
    @Column(name = "alan_adi")
    private String alanAdi;

    @Column(name = "eski_deger_metin")
    private String eskiDegerMetin;

    @Column(name = "yeni_deger_metin")
    private String yeniDegerMetin;

    // Bu hareket bir servis kaydı kapsamında üretildiyse üst iş olayına (ServisKaydi) bağlanır
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "servis_kaydi_id")
    @JsonIgnore
    private ServisKaydi servisKaydi;
}