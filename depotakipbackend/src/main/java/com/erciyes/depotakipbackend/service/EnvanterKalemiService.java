package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.CihazGuncelleRequest;
import com.erciyes.depotakipbackend.dto.YeniCihazRequest;
import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import java.util.List;

public interface EnvanterKalemiService {
    EnvanterKalemi cihazEkle(YeniCihazRequest request);

    // Yeni eklenen metod
    EnvanterKalemi barkodaGoreGetir(String barkod);

    List<EnvanterKalemi> tumCihazlariGetir();

    EnvanterKalemi cihazGuncelle(Long id, CihazGuncelleRequest request);

    void cihazSil(Long id, boolean force);

    // Barkodu/seri no'su olan bir cihaza (kasaya) şu an takılı olan bileşenleri (RAM, SSD vb.) getirir
    List<EnvanterKalemi> bilesenleriGetir(String barkod);

    // Bir bileşeni (RAM, SSD vb.) şu an takılı olduğu ana cihazdan çıkarır — bileşenin kendi
    // detay sayfasından tek tıkla yapılabilsin diye (ana cihazın düzenleme ekranına gitmeden)
    EnvanterKalemi bilesenCikar(Long id);
}