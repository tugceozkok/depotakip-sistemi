package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.LocationRequest;
import com.erciyes.depotakipbackend.entity.Location;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface LocationService {
    Location lokasyonEkle(LocationRequest request);
    List<Location> tumLokasyonlariGetir();
    List<Location> tumLokasyonlariGetir(boolean sadeceAktifler);
    Location lokasyonGuncelle(Long id, String name, String path, String description);
    Location lokasyonGuncelle(Long id, LocationRequest request);
    void lokasyonSil(Long id, boolean force);

    // Excel'den içe aktarma metodu imzası eklendi
    void importLocationsFromExcel(MultipartFile file);
}