package com.erciyes.depotakipbackend.dto.rapor;

import com.erciyes.depotakipbackend.entity.CihazDurumu;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServisDetayRaporItemResponse {

    private Long servisId;
    private LocalDateTime islemTarihi;
    private String barkod;
    private String urunAdi;
    private String seriNo;

    // Tarihsel Event-time Snapshot alanları
    private String kategoriSnapshot;
    private Long kategoriId;
    private String fakulteSnapshot;
    private Long fakulteId;
    private String altBirimSnapshot;
    private Long altBirimId;
    private CihazDurumu durum;
    private String kondisyon;
    private String personelSnapshot;
    private Long personelId;

    // Yapılan işlemler listesi (Snapshot metinleri)
    private List<String> yapilanIslemler;

    // Meta ve Serbest Metin Alanları
    private String islemYapanKullanici;
    private String teknisyenAdi;
    private String geldigiYer;
    private String ebysEvrakNo;
    private String ebysCevapNo;
    private String genelNot;
}
