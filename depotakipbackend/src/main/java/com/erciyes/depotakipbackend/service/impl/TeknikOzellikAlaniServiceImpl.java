package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniGuncelleRequest;
import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniRequest;
import com.erciyes.depotakipbackend.entity.Category;
import com.erciyes.depotakipbackend.entity.TeknikOzellikAlani;
import com.erciyes.depotakipbackend.repository.CategoryRepository;
import com.erciyes.depotakipbackend.repository.ListeDegeriRepository;
import com.erciyes.depotakipbackend.repository.TeknikOzellikAlaniRepository;
import com.erciyes.depotakipbackend.repository.UrunKatalogRepository;
import com.erciyes.depotakipbackend.service.ListeDegeriService;
import com.erciyes.depotakipbackend.service.TeknikOzellikAlaniService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class TeknikOzellikAlaniServiceImpl implements TeknikOzellikAlaniService {

    // Türkçe büyük/küçük harf dönüşümü JVM'in varsayılan locale'ine (genelde en-US) asla
    // bırakılmamalı — "i".toUpperCase() yanlışlıkla noktasız "I" üretir, doğrusu noktalı "İ"dir.
    private static final Locale TR = Locale.forLanguageTag("tr");

    private final TeknikOzellikAlaniRepository teknikOzellikAlaniRepository;
    private final CategoryRepository categoryRepository;
    private final ListeDegeriService listeDegeriService;
    private final ListeDegeriRepository listeDegeriRepository;
    private final UrunKatalogRepository urunKatalogRepository;

    @Override
    public List<TeknikOzellikAlani> alanlariGetir(Long kategoriId) {
        return alanlariGetir(kategoriId, true);
    }

    @Override
    public List<TeknikOzellikAlani> alanlariGetir(Long kategoriId, boolean sadeceAktifler) {
        if (sadeceAktifler) {
            return teknikOzellikAlaniRepository.findByKategoriIdAndAktifTrueOrderBySiraNoAsc(kategoriId);
        }
        return teknikOzellikAlaniRepository.findByKategoriIdOrderBySiraNoAsc(kategoriId);
    }

    @Override
    @Transactional
    public TeknikOzellikAlani alanEkle(TeknikOzellikAlaniRequest request) {
        if (request.getKategoriId() == null) {
            throw new IllegalArgumentException("Hata: Kategori seçilmedi!");
        }
        String temizEtiket = request.getAlanEtiketi() == null ? "" : request.getAlanEtiketi().trim();
        if (temizEtiket.isEmpty()) {
            throw new IllegalArgumentException("Hata: Özellik başlığı boş olamaz!");
        }

        Category kategori = categoryRepository.findById(request.getKategoriId())
                .orElseThrow(() -> new NoSuchElementException("Kategori bulunamadı."));

        Optional<TeknikOzellikAlani> mevcut = teknikOzellikAlaniRepository.findByKategoriIdAndAlanEtiketiIgnoreCase(kategori.getId(), temizEtiket);
        if (mevcut.isPresent()) {
            TeknikOzellikAlani toa = mevcut.get();
            if (toa.isAktif()) {
                throw new IllegalStateException("Hata: \"" + temizEtiket + "\" özelliği bu kategoride zaten mevcut!");
            }
            // Pasifse yeniden aktifleştir
            toa.setAktif(true);
            TeknikOzellikAlani kaydedilen = teknikOzellikAlaniRepository.save(toa);
            String listeAnahtari = kategori.getId() + ":" + kaydedilen.getAlanAnahtari();
            if (request.getSecenekler() != null) {
                for (String secenek : request.getSecenekler()) {
                    if (secenek != null && !secenek.trim().isEmpty()) {
                        listeDegeriService.degerEkle(listeAnahtari, secenek);
                    }
                }
            }
            return kaydedilen;
        }

        int sonraSiraNo = teknikOzellikAlaniRepository.findTopByKategoriIdOrderBySiraNoDesc(kategori.getId())
                .map(mevcutSon -> mevcutSon.getSiraNo() + 1)
                .orElse(0);

        TeknikOzellikAlani yeniAlan = new TeknikOzellikAlani();
        yeniAlan.setKategori(kategori);
        yeniAlan.setAlanAnahtari(alanAnahtariUret(kategori.getId(), temizEtiket));
        yeniAlan.setAlanEtiketi(basHarfBuyukYap(temizEtiket));
        yeniAlan.setSiraNo(sonraSiraNo);
        yeniAlan.setAktif(true);
        TeknikOzellikAlani kaydedilen = teknikOzellikAlaniRepository.save(yeniAlan);

        String listeAnahtari = kategori.getId() + ":" + kaydedilen.getAlanAnahtari();
        if (request.getSecenekler() != null) {
            for (String secenek : request.getSecenekler()) {
                if (secenek != null && !secenek.trim().isEmpty()) {
                    listeDegeriService.degerEkle(listeAnahtari, secenek);
                }
            }
        }

        return kaydedilen;
    }

    @Override
    @Transactional
    public TeknikOzellikAlani alanGuncelle(Long id, TeknikOzellikAlaniGuncelleRequest request) {
        TeknikOzellikAlani toa = teknikOzellikAlaniRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Hata: " + id + " ID'li teknik özellik alanı bulunamadı!"));

        if (request.getAlanEtiketi() != null) {
            String temizEtiket = basHarfBuyukYap(request.getAlanEtiketi().trim());
            if (temizEtiket.isEmpty()) {
                throw new IllegalArgumentException("Hata: Özellik başlığı boş olamaz!");
            }
            if (teknikOzellikAlaniRepository.existsByKategoriIdAndAlanEtiketiIgnoreCaseAndIdNot(toa.getKategori().getId(), temizEtiket, id)) {
                throw new IllegalStateException("Hata: \"" + temizEtiket + "\" özelliği bu kategoride zaten mevcut!");
            }
            // alanAnahtari DEĞİŞTİRİLMEZ (immutable), böylece JSONB anahtarları bozulmaz
            toa.setAlanEtiketi(temizEtiket);
        }

        if (request.getAktif() != null) {
            toa.setAktif(request.getAktif());
        }

        return teknikOzellikAlaniRepository.save(toa);
    }

    @Override
    @Transactional
    public void alanSil(Long id) {
        TeknikOzellikAlani toa = teknikOzellikAlaniRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Hata: " + id + " ID'li teknik özellik alanı bulunamadı!"));

        boolean kullanildi = urunKatalogRepository.existsByTeknikOzellikKey(toa.getKategori().getId(), toa.getAlanAnahtari());
        if (kullanildi) {
            // Kullanımda olan alan hard delete edilmez; pasife alınır
            toa.setAktif(false);
            teknikOzellikAlaniRepository.save(toa);
        } else {
            // Kullanılmamışsa seçenekleriyle birlikte güvenle hard delete edilir
            String listeAnahtari = toa.getKategori().getId() + ":" + toa.getAlanAnahtari();
            listeDegeriRepository.deleteAll(listeDegeriRepository.findByListeAnahtariOrderBySiraNoAsc(listeAnahtari));
            teknikOzellikAlaniRepository.delete(toa);
        }
    }

    // "tip" -> "Tip", "istanbul" -> "İstanbul" (Türkçe'de küçük i'nin büyüğü noktalı İ'dir).
    private String basHarfBuyukYap(String s) {
        String t = s.trim();
        if (t.isEmpty()) return t;
        return t.substring(0, 1).toUpperCase(TR) + t.substring(1).toLowerCase(TR);
    }

    // Etiketten okunabilir, ASCII, makine-anahtarı üretir (örn. "Tip" -> "tip",
    // "Güç (Watt)" -> "guc_watt"); aynı kategoride çakışırsa _2, _3... eklenir.
    private String alanAnahtariUret(Long kategoriId, String etiket) {
        String temel = slugUret(etiket);
        String aday = temel;
        int sira = 2;
        while (teknikOzellikAlaniRepository.existsByKategoriIdAndAlanAnahtari(kategoriId, aday)) {
            aday = temel + "_" + sira;
            sira++;
        }
        return aday;
    }

    private String slugUret(String etiket) {
        String kucuk = etiket.trim().toLowerCase(TR);
        StringBuilder sb = new StringBuilder();
        for (char c : kucuk.toCharArray()) {
            switch (c) {
                case 'ı':
                case 'i':
                    sb.append('i');
                    break;
                case 'ş':
                    sb.append('s');
                    break;
                case 'ğ':
                    sb.append('g');
                    break;
                case 'ü':
                    sb.append('u');
                    break;
                case 'ö':
                    sb.append('o');
                    break;
                case 'ç':
                    sb.append('c');
                    break;
                default:
                    if (c < 128 && Character.isLetterOrDigit(c)) {
                        sb.append(c);
                    } else {
                        sb.append('_');
                    }
            }
        }
        String slug = sb.toString().replaceAll("_+", "_").replaceAll("^_|_$", "");
        return slug.isEmpty() ? "ozellik" : slug;
    }
}

