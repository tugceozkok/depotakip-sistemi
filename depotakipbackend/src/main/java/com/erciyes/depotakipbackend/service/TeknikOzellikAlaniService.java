package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniGuncelleRequest;
import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniRequest;
import com.erciyes.depotakipbackend.entity.TeknikOzellikAlani;

import java.util.List;

public interface TeknikOzellikAlaniService {
    List<TeknikOzellikAlani> alanlariGetir(Long kategoriId);
    List<TeknikOzellikAlani> alanlariGetir(Long kategoriId, boolean sadeceAktifler);
    TeknikOzellikAlani alanEkle(TeknikOzellikAlaniRequest request);
    TeknikOzellikAlani alanGuncelle(Long id, TeknikOzellikAlaniGuncelleRequest request);
    void alanSil(Long id);
}
