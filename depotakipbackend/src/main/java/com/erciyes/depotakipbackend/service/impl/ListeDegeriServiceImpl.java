package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.ListeDegeriGuncelleRequest;
import com.erciyes.depotakipbackend.entity.ListeDegeri;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.ListeDegeriService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ListeDegeriServiceImpl implements ListeDegeriService {

    // Türkçe büyük harf dönüşümü JVM varsayılan locale'ine (genelde en-US) bırakılırsa
    // "i" yanlışlıkla noktasız "I"ya döner, doğrusu noktalı "İ"dir.
    private static final Locale TR = Locale.forLanguageTag("tr");

    private final ListeDegeriRepository listeDegeriRepository;
    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final ServisKaydiRepository servisKaydiRepository;
    private final ServisKaydiYapilanIslemRepository servisKaydiYapilanIslemRepository;
    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final UrunKatalogRepository urunKatalogRepository;

    @Override
    public List<ListeDegeri> listeGetir(String listeAnahtari) {
        return listeGetir(listeAnahtari, true);
    }

    @Override
    public List<ListeDegeri> listeGetir(String listeAnahtari, boolean sadeceAktifler) {
        if (sadeceAktifler) {
            return listeDegeriRepository.findByListeAnahtariAndAktifTrueOrderBySiraNoAsc(listeAnahtari);
        }
        return listeDegeriRepository.findByListeAnahtariOrderBySiraNoAsc(listeAnahtari);
    }

    @Override
    @Transactional
    public ListeDegeri degerEkle(String listeAnahtari, String deger) {
        String temizDeger = deger != null ? deger.trim() : "";
        if (temizDeger.isEmpty()) {
            throw new IllegalArgumentException("Hata: Değer boş olamaz!");
        }

        Optional<ListeDegeri> mevcut = listeDegeriRepository.findByListeAnahtariAndDegerIgnoreCase(listeAnahtari, temizDeger);
        if (mevcut.isPresent()) {
            ListeDegeri ld = mevcut.get();
            if (ld.isAktif()) {
                throw new IllegalStateException("Hata: \"" + temizDeger + "\" bu listede zaten mevcut!");
            }
            // Pasif kayıt varsa duplicate üretmek yerine yeniden aktifleştir ve kullanıcının yazımını güncelle
            ld.setDeger(temizDeger);
            ld.setAktif(true);
            return listeDegeriRepository.save(ld);
        }

        int sonraSiraNo = listeDegeriRepository.findTopByListeAnahtariOrderBySiraNoDesc(listeAnahtari)
                .map(mevcutSon -> mevcutSon.getSiraNo() + 1)
                .orElse(0);

        ListeDegeri yeniDeger = new ListeDegeri();
        yeniDeger.setListeAnahtari(listeAnahtari);
        yeniDeger.setDeger(temizDeger);
        yeniDeger.setSiraNo(sonraSiraNo);
        yeniDeger.setAktif(true);

        return listeDegeriRepository.save(yeniDeger);
    }

    @Override
    @Transactional
    public ListeDegeri degerGuncelle(Long id, ListeDegeriGuncelleRequest request) {
        ListeDegeri ld = listeDegeriRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Hata: " + id + " ID'li liste değeri bulunamadı!"));

        if (request.getDeger() != null) {
            String temizYeni = request.getDeger().trim();
            if (temizYeni.isEmpty()) {
                throw new IllegalArgumentException("Hata: Değer boş olamaz!");
            }

            if (!temizYeni.equalsIgnoreCase(ld.getDeger())) {
                // Yeni değer zaten var mı?
                Optional<ListeDegeri> ayniVarMi = listeDegeriRepository.findByListeAnahtariAndDegerIgnoreCase(ld.getListeAnahtari(), temizYeni);
                if (ayniVarMi.isPresent() && !ayniVarMi.get().getId().equals(id) && ayniVarMi.get().isAktif()) {
                    throw new IllegalStateException("Hata: \"" + temizYeni + "\" bu listede zaten mevcut!");
                }

                boolean kullanildi = isListeDegeriUsed(ld);
                if (!kullanildi) {
                    // Kullanılmamışsa doğrudan rename yapılabilir
                    ld.setDeger(temizYeni);
                    if (request.getAktif() != null) {
                        ld.setAktif(request.getAktif());
                    }
                    return listeDegeriRepository.save(ld);
                } else {
                    // Kullanılmışsa eski kayıt bozulmaz: eski pasife alınır, yeni değer oluşturulur/reaktive edilir
                    ld.setAktif(false);
                    listeDegeriRepository.save(ld);
                    return degerEkle(ld.getListeAnahtari(), temizYeni);
                }
            } else {
                // Sadece casing düzeltmesi yapılıyorsa ve kullanılmamışsa güncellenebilir
                ld.setDeger(temizYeni);
            }
        }

        if (request.getAktif() != null) {
            ld.setAktif(request.getAktif());
        }

        return listeDegeriRepository.save(ld);
    }

    @Override
    @Transactional
    public void degerSil(Long id) {
        ListeDegeri ld = listeDegeriRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Hata: " + id + " ID'li liste değeri bulunamadı!"));

        if (isListeDegeriUsed(ld)) {
            // Kullanımda olan değer hard delete edilmez; pasife alınır (audit korunur)
            ld.setAktif(false);
            listeDegeriRepository.save(ld);
        } else {
            // Kullanılmamış değer güvenle hard delete edilir
            listeDegeriRepository.delete(ld);
        }
    }

    private boolean isListeDegeriUsed(ListeDegeri ld) {
        Long id = ld.getId();
        if (envanterKalemiRepository.existsByDurumDegeriId(id)) return true;
        if (servisKaydiRepository.existsByKondisyonDegeriId(id)) return true;
        if (servisKaydiYapilanIslemRepository.existsByListeDegeriId(id)) return true;
        if (envanterHareketiRepository.existsByBakimTuruDegeriId(id)) return true;
        if (envanterHareketiRepository.existsByYapilanIslemDegerleriId(id)) return true;

        if (ld.getListeAnahtari() != null && ld.getListeAnahtari().contains(":")) {
            String[] parts = ld.getListeAnahtari().split(":", 2);
            if (parts.length == 2 && urunKatalogRepository.existsByTeknikOzellikDegeri(parts[1], ld.getDeger())) {
                return true;
            }
        }

        return false;
    }
}
