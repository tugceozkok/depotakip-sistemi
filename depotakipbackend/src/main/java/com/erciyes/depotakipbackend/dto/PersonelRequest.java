package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PersonelRequest {
    private String ad;
    private String soyad;
    private String sicilNo;
    private String unvan; // Örn: "Prof. Dr.", "Arş. Gör."
    private Long departmanId; // Location (fakülte.bölüm.lab) id'si

    // Yeni eklenen opsiyonel iletişim bilgileri
    private String telefon;
    private String eposta;

    private Boolean aktif;
}