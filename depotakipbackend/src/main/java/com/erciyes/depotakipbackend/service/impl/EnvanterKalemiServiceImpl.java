package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.CihazGuncelleRequest;
import com.erciyes.depotakipbackend.dto.YeniCihazRequest;
import com.erciyes.depotakipbackend.entity.CihazDurumu;
import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import com.erciyes.depotakipbackend.entity.IslemTipi;
import com.erciyes.depotakipbackend.entity.KategoriTipi;
import com.erciyes.depotakipbackend.entity.ListeDegeri;
import com.erciyes.depotakipbackend.entity.Location;
import com.erciyes.depotakipbackend.entity.SystemUser;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import com.erciyes.depotakipbackend.repository.EnvanterHareketiRepository;
import com.erciyes.depotakipbackend.repository.EnvanterKalemiRepository;
import com.erciyes.depotakipbackend.repository.ListeDegeriRepository;
import com.erciyes.depotakipbackend.repository.LocationRepository;
import com.erciyes.depotakipbackend.repository.ServisKaydiRepository;
import com.erciyes.depotakipbackend.repository.SystemUserRepository;
import com.erciyes.depotakipbackend.repository.UrunKatalogRepository;
import com.erciyes.depotakipbackend.service.EnvanterKalemiService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class EnvanterKalemiServiceImpl implements EnvanterKalemiService {

    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final UrunKatalogRepository urunKatalogRepository;
    private final LocationRepository locationRepository;
    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final SystemUserRepository systemUserRepository;
    private final ListeDegeriRepository listeDegeriRepository;
    private final ServisKaydiRepository servisKaydiRepository;

    // "DURUM" listesindeki bir metin değerini (ör. "Sıfır Alınmış") gerçek ListeDegeri FK'sine
    // çözümler — kondisyon artık serbest metin değil, liste_degerleri'ne referans (3NF).
    private ListeDegeri durumDegeriCozumle(String deger) {
        return listeDegeriRepository.findByListeAnahtariAndDeger("DURUM", deger)
                .orElseThrow(() -> new IllegalArgumentException("Hata: \"" + deger + "\" geçerli bir Durum değeri değil."));
    }

    // Bileşenler (RAM/SSD/Ekran Kartı vb.) fiziksel olarak barkodsuz/TKN'siz küçük
    // parçalardır — kullanıcı arayüzden bu iki alanı girmez, burada arka planda
    // benzersiz bir barkod üretilir (barkod yine de DB'de NOT NULL/UNIQUE).
    private String otomatikBilesenBarkodUret() {
        String aday;
        do {
            aday = "BIL-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (envanterKalemiRepository.existsByBarkod(aday));
        return aday;
    }

    @Override
    @Transactional
    public EnvanterKalemi cihazEkle(YeniCihazRequest request) {

        UrunKatalog katalog = urunKatalogRepository.findById(request.getUrunKatalogId())
                .orElseThrow(() -> new RuntimeException("Hata: Ürün kataloğu bulunamadı!"));

        boolean bilesenMi = katalog.getKategori().getTip() == KategoriTipi.BILESEN;

        String barkod = request.getBarkod();
        String tasinirKayitNo = request.getTasinirKayitNo();

        if (bilesenMi) {
            if (barkod == null || barkod.isBlank()) {
                barkod = otomatikBilesenBarkodUret();
            }
            // tasinirKayitNo boş bırakılabilir — bileşenler için TKN tutulmaz. Boş string DEĞİL,
            // gerçek null kaydedilmeli: TKN kolonunda UNIQUE kısıt var ve Postgres birden fazla
            // NULL'a izin verirken birden fazla boş string'e ("") izin vermez — aksi halde ikinci
            // bileşen kaydında "duplicate key value violates unique constraint" hatası alınır.
            if (tasinirKayitNo != null && tasinirKayitNo.isBlank()) {
                tasinirKayitNo = null;
            }
        } else {
            if (barkod == null || barkod.isBlank()) {
                throw new IllegalArgumentException("Hata: Barkod alanı boş bırakılamaz!");
            }
            if (tasinirKayitNo == null || tasinirKayitNo.isBlank()) {
                throw new IllegalArgumentException("Hata: Taşınır kayıt no boş bırakılamaz!");
            }
        }

        // Barkodun ve taşınır kayıt no'nun benzersiz olduğundan emin ol
        if (envanterKalemiRepository.existsByBarkod(barkod)) {
            throw new RuntimeException("Hata: Bu barkod (" + barkod + ") zaten sistemde kayıtlı!");
        }
        if (tasinirKayitNo != null && !tasinirKayitNo.isBlank() && envanterKalemiRepository.existsByTasinirKayitNo(tasinirKayitNo)) {
            throw new RuntimeException("Hata: Bu taşınır kayıt no (" + tasinirKayitNo + ") zaten sistemde kayıtlı!");
        }

        Location ilkLokasyon = locationRepository.findById(request.getLokasyonId())
                .orElseThrow(() -> new RuntimeException("Hata: Lokasyon bulunamadı!"));

        if (!ilkLokasyon.isAktif()) {
            throw new IllegalStateException("Hata: Seçilen lokasyon pasif durumdadır, yeni cihaz eklenemez.");
        }
        if (!katalog.getKategori().isAktif()) {
            throw new IllegalStateException("Hata: Seçilen ürünün kategorisi pasif durumdadır, yeni cihaz eklenemez.");
        }

        EnvanterKalemi yeniCihaz = new EnvanterKalemi();
        yeniCihaz.setBarkod(barkod);
        yeniCihaz.setSeriNo(request.getSeriNo());
        yeniCihaz.setUrunKatalog(katalog);
        yeniCihaz.setLokasyon(ilkLokasyon);

        // Yeni eklenen alanların DTO'dan Entity'ye aktarılması
        yeniCihaz.setTasinirKayitNo(tasinirKayitNo);
        yeniCihaz.setBilesenSeriNolari(request.getBilesenSeriNolari());

        // Sisteme ilk giren cihaz varsayılan olarak depodadır ve kimseye zimmetli değildir
        yeniCihaz.setDurum(CihazDurumu.DEPODA);
        yeniCihaz.setDurumDegeri(durumDegeriCozumle(request.getKondisyon() != null && !request.getKondisyon().isBlank()
                ? request.getKondisyon()
                : "Sıfır Alınmış"));

        EnvanterKalemi kaydedilenCihaz = envanterKalemiRepository.save(yeniCihaz);
        bilesenleriGuncelle(kaydedilenCihaz, request.getBilesenCihazIdleri());

        EnvanterHareketi ilkKayit = new EnvanterHareketi();
        ilkKayit.setEnvanterKalemi(kaydedilenCihaz);
        ilkKayit.setIslemTipi(IslemTipi.KAYIT_OLUSTURULDU);
        ilkKayit.setIslemTarihi(LocalDateTime.now());
        ilkKayit.setIslemYapan(aktifKullaniciyiGetir());
        ilkKayit.setYeniLokasyon(ilkLokasyon);
        envanterHareketiRepository.save(ilkKayit);

        return kaydedilenCihaz;
    }

    @Override
    public EnvanterKalemi barkodaGoreGetir(String barkod) {
        return envanterKalemiRepository.findByBarkod(barkod)
                .orElseThrow(() -> new RuntimeException("Hata: " + barkod + " barkodlu cihaz bulunamadı!"));
    }

    @Override
    public List<EnvanterKalemi> tumCihazlariGetir() {
        return envanterKalemiRepository.findAllByOrderByIdDesc();
    }

    @Override
    @Transactional
    public EnvanterKalemi cihazGuncelle(Long id, CihazGuncelleRequest request) {
        EnvanterKalemi cihaz = envanterKalemiRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li cihaz bulunamadı!"));

        UrunKatalog katalog = urunKatalogRepository.findById(request.getUrunKatalogId())
                .orElseThrow(() -> new RuntimeException("Hata: Ürün kataloğu bulunamadı!"));

        boolean bilesenMi = katalog.getKategori().getTip() == KategoriTipi.BILESEN;

        // Bileşen formunda Barkod/TKN alanları gösterilmediği için istek boş gelir —
        // bu durumda mevcut değerler korunur. İzlenebilir Cihaz'da ikisi de zorunludur.
        String barkod = request.getBarkod() != null && !request.getBarkod().isBlank() ? request.getBarkod() : cihaz.getBarkod();
        String tasinirKayitNo = request.getTasinirKayitNo() != null && !request.getTasinirKayitNo().isBlank()
                ? request.getTasinirKayitNo() : cihaz.getTasinirKayitNo();

        if (bilesenMi) {
            // Aynı sebeple burada da boş string değil gerçek null tutulmalı (bkz. cihazEkle).
            if (tasinirKayitNo != null && tasinirKayitNo.isBlank()) {
                tasinirKayitNo = null;
            }
        } else {
            if (barkod == null || barkod.isBlank()) {
                throw new IllegalArgumentException("Hata: Barkod alanı boş bırakılamaz!");
            }
            if (tasinirKayitNo == null || tasinirKayitNo.isBlank()) {
                throw new IllegalArgumentException("Hata: Taşınır kayıt no boş bırakılamaz!");
            }
        }

        if (envanterKalemiRepository.existsByBarkodAndIdNot(barkod, id)) {
            throw new RuntimeException("Hata: Bu barkod (" + barkod + ") zaten sistemde kayıtlı!");
        }
        if (tasinirKayitNo != null && !tasinirKayitNo.isBlank() && envanterKalemiRepository.existsByTasinirKayitNoAndIdNot(tasinirKayitNo, id)) {
            throw new RuntimeException("Hata: Bu taşınır kayıt no (" + tasinirKayitNo + ") zaten sistemde kayıtlı!");
        }

        List<String> degisiklikler = new ArrayList<>();
        if (!cihaz.getBarkod().equals(barkod)) {
            degisiklikler.add("Barkod: " + cihaz.getBarkod() + " → " + barkod);
        }
        if (!Objects.equals(cihaz.getSeriNo(), request.getSeriNo())) {
            degisiklikler.add("Seri No: " + (cihaz.getSeriNo() != null ? cihaz.getSeriNo() : "-") + " → " + (request.getSeriNo() != null ? request.getSeriNo() : "-"));
        }
        if (!Objects.equals(cihaz.getTasinirKayitNo(), tasinirKayitNo)) {
            degisiklikler.add("Taşınır Kayıt No: " + (cihaz.getTasinirKayitNo() != null ? cihaz.getTasinirKayitNo() : "-") + " → " + (tasinirKayitNo != null ? tasinirKayitNo : "-"));
        }
        if (!cihaz.getUrunKatalog().getId().equals(katalog.getId())) {
            degisiklikler.add("Ürün Modeli: " + urunEtiketi(cihaz.getUrunKatalog()) + " → " + urunEtiketi(katalog));
        }
        String yeniKondisyon = request.getKondisyon() != null && !request.getKondisyon().isBlank()
                ? request.getKondisyon()
                : cihaz.getKondisyon();
        if (!Objects.equals(cihaz.getKondisyon(), yeniKondisyon)) {
            degisiklikler.add("Durum: " + (cihaz.getKondisyon() != null ? cihaz.getKondisyon() : "-") + " → " + yeniKondisyon);
        }

        // Kasıtlı olarak durum/lokasyon/zimmetliPersonel burada değiştirilmiyor —
        // bunlar yalnızca hareket (Zimmet & İşlem) akışı üzerinden değişir
        cihaz.setBarkod(barkod);
        cihaz.setSeriNo(request.getSeriNo());
        cihaz.setTasinirKayitNo(tasinirKayitNo);
        cihaz.setUrunKatalog(katalog);
        cihaz.setBilesenSeriNolari(request.getBilesenSeriNolari());
        cihaz.setDurumDegeri(durumDegeriCozumle(yeniKondisyon));

        EnvanterKalemi guncellenenCihaz = envanterKalemiRepository.save(cihaz);
        degisiklikler.addAll(bilesenleriGuncelle(guncellenenCihaz, request.getBilesenCihazIdleri()));

        if (!degisiklikler.isEmpty()) {
            EnvanterHareketi kayit = new EnvanterHareketi();
            kayit.setEnvanterKalemi(guncellenenCihaz);
            kayit.setIslemTipi(IslemTipi.BILGI_GUNCELLEME);
            kayit.setIslemTarihi(LocalDateTime.now());
            kayit.setIslemYapan(aktifKullaniciyiGetir());
            kayit.setIslemAciklamasi(String.join("; ", degisiklikler));
            envanterHareketiRepository.save(kayit);
        }

        return guncellenenCihaz;
    }

    private String urunEtiketi(UrunKatalog urun) {
        String marka = urun.getMarka();
        String modelYaAdi = urun.getModel() != null ? urun.getModel() : urun.getAd();
        return marka != null ? marka + " " + modelYaAdi : modelYaAdi;
    }

    private SystemUser aktifKullaniciyiGetir() {
        String aktifKullaniciAdi = SecurityContextHolder.getContext().getAuthentication().getName();
        return systemUserRepository.findByUsername(aktifKullaniciAdi)
                .orElseThrow(() -> new RuntimeException("Hata: İşlemi yapan aktif kullanıcı bulunamadı!"));
    }

    @Override
    @Transactional
    public void cihazSil(Long id, boolean force) {
        EnvanterKalemi cihaz = envanterKalemiRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li cihaz bulunamadı!"));

        if (servisKaydiRepository.existsByEnvanterKalemiId(id) || envanterHareketiRepository.existsByEnvanterKalemiIdAndIslemTipiNot(id, IslemTipi.KAYIT_OLUSTURULDU)) {
            throw new IllegalStateException("Hata: Bu cihaz üzerinde geçmiş servis veya hareket kaydı bulunmaktadır, denetim izi güvenliği nedeniyle silinemez. Cihazı kullanım dışı bırakmak için durumunu 'Hurda' yapabilirsiniz.");
        }

        // Bu cihaza takılı bileşenler varsa (RAM, SSD vb.), silmeden önce onları sök
        // (kendileri ayrı birer cihaz olarak sistemde kalmaya devam eder)
        List<EnvanterKalemi> bilesenler = envanterKalemiRepository.findByTakildigiCihazId(id);
        for (EnvanterKalemi bilesen : bilesenler) {
            bilesen.setTakildigiCihaz(null);
            envanterKalemiRepository.save(bilesen);
        }

        // Yukarıdaki kontrolü geçtiyse geriye sadece kendi KAYIT_OLUSTURULDU kaydı kalmış olabilir — o da silinmeli
        envanterHareketiRepository.deleteByEnvanterKalemiId(id);
        envanterKalemiRepository.delete(cihaz);
    }

    @Override
    public List<EnvanterKalemi> bilesenleriGetir(String barkod) {
        EnvanterKalemi cihaz = envanterKalemiRepository.findByBarkod(barkod)
                .orElseThrow(() -> new RuntimeException("Hata: " + barkod + " barkodlu cihaz bulunamadı!"));
        return envanterKalemiRepository.findByTakildigiCihazId(cihaz.getId());
    }

    @Override
    @Transactional
    public EnvanterKalemi bilesenCikar(Long id) {
        EnvanterKalemi bilesen = envanterKalemiRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li cihaz bulunamadı!"));

        EnvanterKalemi anaCihaz = bilesen.getTakildigiCihaz();
        if (anaCihaz == null) {
            throw new IllegalStateException("Hata: Bu bileşen şu an herhangi bir cihaza takılı değil!");
        }

        bilesen.setTakildigiCihaz(null);
        bilesen.setDurum(CihazDurumu.DEPODA);
        bilesen.setZimmetliPersonel(null);
        envanterKalemiRepository.save(bilesen);

        EnvanterHareketi kayit = new EnvanterHareketi();
        kayit.setEnvanterKalemi(bilesen);
        kayit.setIslemTipi(IslemTipi.BILGI_GUNCELLEME);
        kayit.setIslemTarihi(LocalDateTime.now());
        kayit.setIslemYapan(aktifKullaniciyiGetir());
        kayit.setIslemAciklamasi(urunEtiketi(anaCihaz.getUrunKatalog()) + " (" + anaCihaz.getBarkod() + ") cihazından çıkarıldı");
        envanterHareketiRepository.save(kayit);

        return bilesen;
    }

    // Bir cihazın (kasanın) bileşen listesini (bilesenCihazIdleri) verilen hedef listeyle
    // eşleşecek şekilde günceller: eskiden takılı olup yeni listede olmayanları söker,
    // yeni listedekileri bu cihaza takar.
    // Geriye, hareket geçmişinde gösterilecek somut değişiklik notlarını döner
    // (ör. "Kingston Fury 16GB DDR4-3200 takıldı") — boşsa değişiklik yok demektir.
    // Bir bileşen takılıyken (başka bir cihaza bağlıyken) kendi başına bağımsız bir Durum/Zimmet
    // Sahibi taşımaması için: takılırken Durum + Zimmet Sahibi + Lokasyon ana cihazdan aynen
    // kopyalanır (sadece DEPODA'daki bileşenler takılabilir — önceki bağımsız durumu güvenli
    // başlangıç noktası olsun diye); sökülünce Durum DEPODA'ya döner, Zimmet Sahibi boşaltılır.
    // Takılıyken ana cihazın Durum/Zimmet/Lokasyon'u değişirse ayrıca bkz.
    // EnvanterHareketiServiceImpl.bilesenleriEslestir — o da aynı senkronu servis kaydı üzerinden sağlar.
    private List<String> bilesenleriGuncelle(EnvanterKalemi anaCihaz, List<Long> yeniBilesenIdleri) {
        List<Long> hedefIdler = yeniBilesenIdleri != null ? yeniBilesenIdleri : List.of();
        List<String> notlar = new ArrayList<>();

        List<EnvanterKalemi> mevcutBilesenler = envanterKalemiRepository.findByTakildigiCihazId(anaCihaz.getId());
        for (EnvanterKalemi mevcut : mevcutBilesenler) {
            if (!hedefIdler.contains(mevcut.getId())) {
                mevcut.setTakildigiCihaz(null);
                mevcut.setDurum(CihazDurumu.DEPODA);
                mevcut.setZimmetliPersonel(null);
                envanterKalemiRepository.save(mevcut);
                notlar.add(urunEtiketi(mevcut.getUrunKatalog()) + " çıkarıldı");
            }
        }

        for (Long bilesenId : hedefIdler) {
            if (bilesenId.equals(anaCihaz.getId())) {
                throw new IllegalStateException("Hata: Bir cihaz kendisine bileşen olarak takılamaz!");
            }
            EnvanterKalemi bilesen = envanterKalemiRepository.findById(bilesenId)
                    .orElseThrow(() -> new RuntimeException("Hata: Bileşen olarak seçilen cihaz (id=" + bilesenId + ") bulunamadı!"));

            boolean zatenBuCihazaTakili = bilesen.getTakildigiCihaz() != null && bilesen.getTakildigiCihaz().getId().equals(anaCihaz.getId());
            if (!zatenBuCihazaTakili) {
                if (bilesen.getDurum() != CihazDurumu.DEPODA) {
                    throw new IllegalStateException("Hata: " + urunEtiketi(bilesen.getUrunKatalog()) + " (" + bilesen.getBarkod()
                            + ") \"" + bilesen.getDurum() + "\" durumunda olduğu için bir cihaza takılamaz. Önce durumunu Depoda'ya getirin.");
                }
                bilesen.setDurum(anaCihaz.getDurum());
                bilesen.setZimmetliPersonel(anaCihaz.getZimmetliPersonel());
                notlar.add(urunEtiketi(bilesen.getUrunKatalog()) + " takıldı");
            }
            // Bileşen artık ana cihazın içinde demektir — fiziksel olarak onunla aynı yerdedir.
            bilesen.setLokasyon(anaCihaz.getLokasyon());
            bilesen.setTakildigiCihaz(anaCihaz);
            envanterKalemiRepository.save(bilesen);
        }
        return notlar;
    }
}