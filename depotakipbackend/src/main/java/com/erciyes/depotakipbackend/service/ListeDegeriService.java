package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.ListeDegeriGuncelleRequest;
import com.erciyes.depotakipbackend.entity.ListeDegeri;
import java.util.List;

public interface ListeDegeriService {
    List<ListeDegeri> listeGetir(String listeAnahtari);
    List<ListeDegeri> listeGetir(String listeAnahtari, boolean sadeceAktifler);
    ListeDegeri degerEkle(String listeAnahtari, String deger);
    ListeDegeri degerGuncelle(Long id, ListeDegeriGuncelleRequest request);
    void degerSil(Long id);
}
