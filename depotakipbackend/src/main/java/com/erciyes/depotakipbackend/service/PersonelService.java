package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.PersonelRequest;
import com.erciyes.depotakipbackend.entity.Personel;
import java.util.List;

public interface PersonelService {
    Personel personelEkle(PersonelRequest request);
    List<Personel> tumPersonelleriGetir();
    List<Personel> tumPersonelleriGetir(boolean sadeceAktifler);
    Personel personelGuncelle(Long id, PersonelRequest request);
    void personelSil(Long id, boolean force);
}