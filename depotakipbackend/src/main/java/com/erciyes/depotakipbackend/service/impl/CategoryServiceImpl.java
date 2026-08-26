package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.CategoryRequest;
import com.erciyes.depotakipbackend.entity.Category;
import com.erciyes.depotakipbackend.entity.KategoriTipi;
import com.erciyes.depotakipbackend.repository.CategoryRepository;
import com.erciyes.depotakipbackend.repository.ServisKaydiRepository;
import com.erciyes.depotakipbackend.repository.UrunKatalogRepository;
import com.erciyes.depotakipbackend.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final UrunKatalogRepository urunKatalogRepository;
    private final ServisKaydiRepository servisKaydiRepository;

    @Override
    @Transactional
    public Category kategoriEkle(String name, String path, String description, KategoriTipi tip) {
        CategoryRequest request = new CategoryRequest();
        request.setName(name);
        request.setPath(path);
        request.setDescription(description);
        request.setTip(tip != null ? tip.name() : null);
        request.setAktif(true);
        return kategoriEkle(request);
    }

    @Override
    @Transactional
    public Category kategoriEkle(CategoryRequest request) {
        if (categoryRepository.existsByName(request.getName())) {
            throw new IllegalStateException("Hata: Bu isimde bir kategori zaten mevcut!");
        }

        Optional<Category> mevcutPath = categoryRepository.findByPath(request.getPath());
        if (mevcutPath.isPresent()) {
            Category cat = mevcutPath.get();
            if (cat.isAktif()) {
                throw new IllegalStateException("Hata: Bu yolda bir kategori zaten mevcut!");
            }
            // Pasif kategori varsa yeniden aktifleştir
            cat.setName(request.getName());
            cat.setDescription(request.getDescription());
            if (request.getTip() != null) {
                try {
                    cat.setTip(KategoriTipi.valueOf(request.getTip()));
                } catch (Exception ignored) {}
            }
            cat.setAktif(true);
            return categoryRepository.save(cat);
        }

        // Üst kategori pasif mi kontrolü
        if (request.getPath() != null && request.getPath().contains(".")) {
            String parentPath = request.getPath().substring(0, request.getPath().lastIndexOf('.'));
            Optional<Category> parent = categoryRepository.findByPath(parentPath);
            if (parent.isPresent() && !parent.get().isAktif()) {
                throw new IllegalStateException("Hata: Bağlı olunacak üst kategori (\"" + parent.get().getName() + "\") pasif durumdadır. Önce üst kategoriyi aktifleştiriniz.");
            }
        }

        Category category = new Category();
        category.setName(request.getName());
        category.setPath(request.getPath());
        category.setDescription(request.getDescription());
        if (request.getTip() != null) {
            try {
                category.setTip(KategoriTipi.valueOf(request.getTip()));
            } catch (Exception ignored) {}
        }
        category.setAktif(request.getAktif() != null ? request.getAktif() : true);

        return categoryRepository.save(category);
    }

    @Override
    public List<Category> tumKategorileriGetir() {
        return tumKategorileriGetir(false);
    }

    @Override
    public List<Category> tumKategorileriGetir(boolean sadeceAktifler) {
        if (sadeceAktifler) {
            return categoryRepository.findByAktifTrue();
        }
        return categoryRepository.findAll();
    }

    @Override
    @Transactional
    public Category kategoriGuncelle(Long id, CategoryRequest request) {
        Category kategori = categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li kategori bulunamadı!"));

        String name = request.getName() != null ? request.getName() : kategori.getName();
        String path = request.getPath() != null ? request.getPath() : kategori.getPath();
        String description = request.getDescription() != null ? request.getDescription() : kategori.getDescription();

        // Aktiflik kontrolü
        if (request.getAktif() != null) {
            boolean yeniAktif = request.getAktif();
            if (!yeniAktif && kategori.isAktif()) {
                // Pasife alma kuralı: Aktif çocuk varsa engelle
                if (categoryRepository.hasActiveChildren(kategori.getPath())) {
                    throw new IllegalStateException("Hata: Bu kategorinin altında aktif alt kategoriler bulunmaktadır. Önce alt kategorileri pasife alınız veya taşıyınız.");
                }
            } else if (yeniAktif && !kategori.isAktif()) {
                // Yeniden aktifleştirme kuralı: Üst kategori pasifse engelle
                if (path != null && path.contains(".")) {
                    String parentPath = path.substring(0, path.lastIndexOf('.'));
                    Optional<Category> parent = categoryRepository.findByPath(parentPath);
                    if (parent.isPresent() && !parent.get().isAktif()) {
                        throw new IllegalStateException("Hata: Bu alt kategorinin bağlı olduğu üst kategori (\"" + parent.get().getName() + "\") pasif durumdadır. Önce üst kategoriyi aktifleştiriniz.");
                    }
                }
            }
            kategori.setAktif(yeniAktif);
        }

        String eskiPath = kategori.getPath();

        if (!kategori.getName().equals(name) && categoryRepository.existsByName(name)) {
            throw new IllegalStateException("Hata: Bu isimde bir kategori zaten mevcut!");
        }
        if (!eskiPath.equals(path) && categoryRepository.existsByPath(path)) {
            throw new IllegalStateException("Hata: Bu yolda bir kategori zaten mevcut!");
        }

        List<Category> altKategoriler = eskiPath.equals(path)
                ? List.of()
                : categoryRepository.findDescendants(eskiPath, id);

        kategori.setName(name);
        kategori.setPath(path);
        kategori.setDescription(description);
        if (request.getTip() != null) {
            try {
                kategori.setTip(KategoriTipi.valueOf(request.getTip()));
            } catch (Exception ignored) {}
        }
        categoryRepository.save(kategori);

        for (Category alt : altKategoriler) {
            String yeniAltPath = path + alt.getPath().substring(eskiPath.length());
            alt.setPath(yeniAltPath);
            categoryRepository.save(alt);
        }

        return kategori;
    }

    @Override
    @Transactional
    public Category kategoriGuncelle(Long id, String name, String path, String description, KategoriTipi tip) {
        CategoryRequest req = new CategoryRequest();
        req.setName(name);
        req.setPath(path);
        req.setDescription(description);
        req.setTip(tip != null ? tip.name() : null);
        return kategoriGuncelle(id, req);
    }

    @Override
    @Transactional
    public void kategoriSil(Long id, boolean force) {
        Category kategori = categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li kategori bulunamadı!"));

        if (categoryRepository.hasChildren(kategori.getPath())) {
            throw new IllegalStateException("Hata: Alt kategorileri olan bir kategori silinemez. Önce alt kategorileri silin veya pasife alın.");
        }

        boolean hasProducts = urunKatalogRepository.existsByKategoriId(id);
        boolean hasService = servisKaydiRepository.existsByKategoriId(id);

        if (hasProducts || hasService) {
            if (!force) {
                throw new IllegalStateException("Hata: Bu kategoriye bağlı ürünler veya servis geçmişi bulunmaktadır, silinemez. Pasife alabilirsiniz.");
            }
            // Force silmede geçmiş veriyi yok etmek yerine denetim izini korumak için pasife alınır
            kategori.setAktif(false);
            categoryRepository.save(kategori);
        } else {
            categoryRepository.delete(kategori);
        }
    }
}