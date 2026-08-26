package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.UrunKatalogRequest;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import java.util.List;

public interface UrunKatalogService {
    UrunKatalog katalogEkle(UrunKatalogRequest request);
    List<UrunKatalog> tumKataloglariGetir();
    UrunKatalog katalogGuncelle(Long id, UrunKatalogRequest request);
    void katalogSil(Long id, boolean force);
}