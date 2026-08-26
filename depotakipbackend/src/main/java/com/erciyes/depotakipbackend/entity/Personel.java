package com.erciyes.depotakipbackend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "personeller")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Personel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String ad;

    @Column(nullable = false)
    private String soyad;

    // Sicil numarasının benzersiz (unique) olmasını sağlıyoruz
    @Column(unique = true, nullable = false)
    private String sicilNo;

    private String unvan;

    // Personelin bağlı olduğu birim/bölüm — Lokasyon hiyerarşisine (fakülte.bölüm.lab)
    // referans veriyor, serbest metin değil (veritabanı tutarlılığı için)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lokasyon_id")
    private Location departman;

    // Opsiyonel iletişim bilgileri
    @Column(name = "telefon")
    private String telefon;

    @Column(name = "eposta")
    private String eposta;

    @Column(name = "aktif", nullable = false)
    private boolean aktif = true;
}