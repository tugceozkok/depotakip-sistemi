package com.erciyes.depotakipbackend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Entity
@Table(name = "servis_kayitlari")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ServisKaydi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "envanter_kalemi_id", nullable = false)
    private EnvanterKalemi envanterKalemi;

    @Column(name = "islem_tarihi", nullable = false)
    private LocalDateTime islemTarihi = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "islem_yapan_kullanici_id", nullable = false)
    private SystemUser islemYapan;

    // --- Tarihsel Kategori (Event-time Snapshot) ---
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kategori_id", nullable = false)
    private Category kategori;

    @Column(name = "kategori_adi_snapshot", nullable = false)
    private String kategoriAdiSnapshot;

    // --- Tarihsel Lokasyon / Fakülte (Event-time Snapshot) ---
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lokasyon_id", nullable = false)
    private Location lokasyon;

    @Column(name = "lokasyon_adi_snapshot", nullable = false)
    private String lokasyonAdiSnapshot;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ana_birim_lokasyon_id", nullable = false)
    private Location anaBirimLokasyon;

    @Column(name = "ana_birim_adi_snapshot", nullable = false)
    private String anaBirimAdiSnapshot;

    @Column(name = "lokasyon_path_snapshot", nullable = false)
    private String lokasyonPathSnapshot;

    // --- Tarihsel Kondisyon (Event-time Snapshot) ---
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kondisyon_liste_degeri_id")
    private ListeDegeri kondisyonDegeri;

    @Column(name = "kondisyon_adi_snapshot")
    private String kondisyonAdiSnapshot;

    // --- Durum ve Zimmet ---
    @Enumerated(EnumType.STRING)
    @Column(name = "durum_sonrasi", nullable = false)
    private CihazDurumu durumSonrasi;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "personel_id")
    private Personel personel;

    @Column(name = "personel_adi_snapshot")
    private String personelAdiSnapshot;

    @Column(name = "geldigi_yer")
    private String geldigiYer;

    // --- Serbest Metinler & Doküman Bilgileri (Raporlanmaz) ---
    @Column(name = "teknisyen_adi")
    private String teknisyenAdi;

    @Column(name = "genel_not", length = 2000)
    private String genelNot;

    @Column(name = "ebys_evrak_no")
    private String ebysEvrakNo;

    @Column(name = "ebys_cevap_no")
    private String ebysCevapNo;

    @Column(name = "bildirim_tarihi")
    private java.time.LocalDate bildirimTarihi;

    @Column(name = "baslama_tarihi")
    private java.time.LocalDate baslamaTarihi;

    @Column(name = "bitis_tarihi")
    private java.time.LocalDate bitisTarihi;

    // --- Yapılan İşlemler (Tarihsel Snapshot'lı Join Entity) ---
    @OneToMany(mappedBy = "servisKaydi", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonIgnore
    private Set<ServisKaydiYapilanIslem> yapilanIslemler = new HashSet<>();

    public void yapilanIslemEkle(ListeDegeri listeDegeri, String islemAdiSnapshot) {
        ServisKaydiYapilanIslem islem = new ServisKaydiYapilanIslem(this, listeDegeri, islemAdiSnapshot);
        this.yapilanIslemler.add(islem);
    }

    @Transient
    public Set<String> getYapilanIslemAdlari() {
        return yapilanIslemler.stream().map(ServisKaydiYapilanIslem::getIslemAdiSnapshot).collect(Collectors.toSet());
    }
}
