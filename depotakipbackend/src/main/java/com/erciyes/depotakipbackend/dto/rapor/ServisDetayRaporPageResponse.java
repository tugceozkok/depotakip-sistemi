package com.erciyes.depotakipbackend.dto.rapor;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ServisDetayRaporPageResponse {

    private List<ServisDetayRaporItemResponse> icerik;
    private int sayfaNo;
    private int sayfaBoyutu;
    private long toplamKayitSayisi;
    private int toplamSayfaSayisi;
    private boolean ilkSayfa;
    private boolean sonSayfa;
}
