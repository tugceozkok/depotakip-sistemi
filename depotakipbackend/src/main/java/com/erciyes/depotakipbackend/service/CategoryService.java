package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.CategoryRequest;
import com.erciyes.depotakipbackend.entity.Category;
import com.erciyes.depotakipbackend.entity.KategoriTipi;
import java.util.List;

public interface CategoryService {
    Category kategoriEkle(String name, String path, String description, KategoriTipi tip);
    Category kategoriEkle(CategoryRequest request);
    List<Category> tumKategorileriGetir();
    List<Category> tumKategorileriGetir(boolean sadeceAktifler);
    Category kategoriGuncelle(Long id, String name, String path, String description, KategoriTipi tip);
    Category kategoriGuncelle(Long id, CategoryRequest request);
    void kategoriSil(Long id, boolean force);
}