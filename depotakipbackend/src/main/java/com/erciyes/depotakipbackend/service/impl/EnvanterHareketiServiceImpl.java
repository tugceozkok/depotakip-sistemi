package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.HareketFiltreRequest;
import com.erciyes.depotakipbackend.dto.SarfMalzemeGonderRequest;
import com.erciyes.depotakipbackend.dto.SarfMalzemeKullanRequest;
import com.erciyes.depotakipbackend.dto.ServisKaydiRequest;
import com.erciyes.depotakipbackend.dto.StokGirisiRequest;
import com.erciyes.depotakipbackend.entity.*;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.EnvanterHareketiService;
import com.erciyes.depotakipbackend.specification.EnvanterHareketiSpecifications;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EnvanterHareketiServiceImpl implements EnvanterHareketiService {

    // Servis Kaydı formundaki "Mevcut Durum" seçenekleri ve log mesajlarında kullanılan
    // etiketler — frontend'deki DURUM_ETIKETLERI ile birebir aynı olmalı (KULLANIMDA artık
    // her yerde "Zimmetli" olarak gösteriliyor, "Kullanımda" değil).
    private static final Map<CihazDurumu, String> DURUM_ETIKETLERI = Map.of(
            CihazDurumu.DEPODA, "Depoda",
            CihazDurumu.KULLANIMDA, "Zimmetli",
            CihazDurumu.BAKIMDA, "Bakımda",
            CihazDurumu.HURDA, "Hurda"
    );

    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final PersonelRepository personelRepository;
    private final LocationRepository locationRepository;
    private final SystemUserRepository systemUserRepository;
    private final UrunKatalogRepository urunKatalogRepository;
    private final ListeDegeriRepository listeDegeriRepository;
    private final ServisKaydiRepository servisKaydiRepository;
    private final EntityManager entityManager;

    // Lokasyonun ait olduğu en üst Fakülte / Ana Birim'i tespit eder (Hiyerarşi Rollup için).
    // Örn: "38015.3801501" -> "38015" (Mühendislik Fakültesi)
    private Location anaBirimBul(Location lokasyon) {
        if (lokasyon == null || lokasyon.getPath() == null) return lokasyon;
        String path = lokasyon.getPath();
        String rootKod = path.contains(".") ? path.split("\\.")[0] : path;
        return locationRepository.findByPath(rootKod)
                .or(() -> locationRepository.findByDescription(rootKod))
                .orElse(lokasyon);
    }

    // Durum/Bakım Türü/Yapılan İşlem metin değerlerini gerçek ListeDegeri FK'sine çözümler
    // (3NF — bu alanlar artık serbest metin değil, liste_degerleri'ne referans).
    private ListeDegeri listeDegeriCozumle(String listeAnahtari, String deger) {
        return listeDegeriRepository.findByListeAnahtariAndDeger(listeAnahtari, deger)
                .orElseThrow(() -> new IllegalArgumentException("Hata: \"" + deger + "\" geçerli bir değer değil."));
    }

    // Bir cihaza takılı bileşenler (RAM, SSD, Ekran Kartı vb.) kendi başlarına bağımsız bir
    // Durum/Zimmet/Lokasyon taşımaz — ana cihazla birebir aynı sayılırlar (fiziksel olarak
    // onun içindedirler). Ana cihazın servis kaydı her kaydedildiğinde, takılı bileşenlerin
    // Durum/Zimmet Sahibi/Lokasyon'u ana cihazınkiyle eşitlenir; aksi halde ör. ana cihaz
    // Bakıma gönderildiğinde bileşen hâlâ "Kullanımda" görünmeye devam eder (bkz. attach
    // anındaki tek seferlik senkron: EnvanterKalemiServiceImpl.bilesenleriGuncelle).
    private void bilesenleriEslestir(EnvanterKalemi cihaz) {
        List<EnvanterKalemi> bilesenler = envanterKalemiRepository.findByTakildigiCihazId(cihaz.getId());
        for (EnvanterKalemi bilesen : bilesenler) {
            bilesen.setLokasyon(cihaz.getLokasyon());
            bilesen.setDurum(cihaz.getDurum());
            bilesen.setZimmetliPersonel(cihaz.getZimmetliPersonel());
            envanterKalemiRepository.save(bilesen);
        }
    }

    private SystemUser aktifKullaniciyiGetir() {
        String aktifKullaniciAdi = SecurityContextHolder.getContext().getAuthentication().getName();
        return systemUserRepository.findByUsername(aktifKullaniciAdi)
                .orElseThrow(() -> new RuntimeException("Hata: İşlemi yapan aktif kullanıcı bulunamadı!"));
    }

    private EnvanterHareketi yeniAlanDegistiSatiri(EnvanterKalemi cihaz, SystemUser islemYapan, String alanAdi, String eskiDeger, String yeniDeger, Set<ListeDegeri> yapilanIslemler) {
        EnvanterHareketi h = new EnvanterHareketi();
        h.setEnvanterKalemi(cihaz);
        h.setIslemTipi(IslemTipi.ALAN_DEGISTI);
        h.setIslemTarihi(LocalDateTime.now());
        h.setIslemYapan(islemYapan);
        h.setAlanAdi(alanAdi);
        h.setEskiDegerMetin(eskiDeger);
        h.setYeniDegerMetin(yeniDeger);
        h.setYapilanIslemDegerleri(yapilanIslemler);
        return h;
    }

    // Servis Kaydı formunda artık serbest metin yerine dropdown'dan (ör. "Format Atıldı",
    // "Donanım Değişimi") çoklu seçilen değerler — bkz. ServisKaydiRequest.yapilanIslemDegerIds.
    // Bu serviste üretilen HER hareket satırına (alan değişikliği + kullanılan parça) aynı
    // set bağlanır ki Hareket Geçmişi filtresi (yapilanIslemDegerleriIds) bu ziyareti bulabilsin.
    private Set<ListeDegeri> yapilanIslemleriCozumle(ServisKaydiRequest request) {
        Set<ListeDegeri> sonuc = new HashSet<>();
        if (request.getYapilanIslemler() != null) {
            for (String deger : request.getYapilanIslemler()) {
                if (deger == null || deger.isBlank()) continue;
                sonuc.add(listeDegeriCozumle("YAPILAN_ISLEM", deger));
            }
        }
        return sonuc;
    }

    // Servis Kaydı formunun tek girişi: kullanıcı işlem türü seçmez, cihazın servis
    // alanlarını (Birim/Altbirim, Mevcut Durum, Zimmet Sahibi, Geldiği Yer) tek seferde
    // günceller. Her alan için mevcut değerle karşılaştırma yapılır; sadece GERÇEKTEN
    // değişen alanlar için ayrı bir ALAN_DEGISTI log satırı üretilir (0, 1 ya da birden
    // fazla satır oluşabilir). Teknisyen adı/notlar/tarihler/EBYS no'ları loglanmadan
    // doğrudan cihazın güncel meta verisi olarak yazılır. Kullanılan parçalar gerçek
    // stok düşümü yapıp kendi SARF_MALZEME_KULLANIMI satırlarını üretir.
    @Override
    @Transactional
    public EnvanterHareketi servisKaydiOlustur(ServisKaydiRequest request) {

        EnvanterKalemi cihaz = envanterKalemiRepository.findByBarkod(request.getBarkod())
                .orElseThrow(() -> new RuntimeException("Hata: " + request.getBarkod() + " barkodlu cihaz bulunamadı!"));

        if (cihaz.getTakildigiCihaz() != null) {
            throw new IllegalStateException("Hata: Bu bileşen şu an " + cihaz.getTakildigiCihaz().getBarkod()
                    + " içine takılı. Önce bu cihazın kendi sayfasından \"Bağlantıyı Kaldır\" ile çıkarın.");
        }

        SystemUser islemYapan = aktifKullaniciyiGetir();
        EnvanterHareketi sonKaydedilenHareket = null;
        Set<ListeDegeri> yapilanIslemler = yapilanIslemleriCozumle(request);

        // --- 0) Event-Time Tarihsel Snapshot Bilgilerinin Hazırlanması ---
        Category olayKategorisi = cihaz.getUrunKatalog().getKategori();
        String kategoriAdiSnapshot = olayKategorisi != null ? olayKategorisi.getName() : "-";

        Location olayLokasyonu = request.getBirimId() != null
                ? locationRepository.findById(request.getBirimId()).orElse(cihaz.getLokasyon())
                : cihaz.getLokasyon();
        Location anaBirim = anaBirimBul(olayLokasyonu);
        String lokasyonAdiSnapshot = olayLokasyonu != null ? olayLokasyonu.getName() : "-";
        String anaBirimAdiSnapshot = anaBirim != null ? anaBirim.getName() : lokasyonAdiSnapshot;
        String lokasyonPathSnapshot = olayLokasyonu != null && olayLokasyonu.getPath() != null ? olayLokasyonu.getPath() : "";

        CihazDurumu durumSonrasi = (request.getMevcutDurum() != null && !request.getMevcutDurum().isBlank())
                ? CihazDurumu.valueOf(request.getMevcutDurum().toUpperCase())
                : cihaz.getDurum();

        Personel hedefPersonel = null;
        String personelAdiSnapshot = null;
        if (durumSonrasi == CihazDurumu.KULLANIMDA && request.getPersonelId() != null) {
            hedefPersonel = personelRepository.findById(request.getPersonelId())
                    .orElseThrow(() -> new RuntimeException("Hata: Personel bulunamadı!"));
            if (!hedefPersonel.isAktif()) {
                throw new IllegalStateException("Hata: Seçilen personel pasif durumdadır, yeni işlem yapılamaz.");
            }
            personelAdiSnapshot = hedefPersonel.getAd() + " " + hedefPersonel.getSoyad();
        }

        // --- 1) Tek ServisKaydi Business Event Nesnesinin Kaydedilmesi ---
        ServisKaydi sk = new ServisKaydi();
        sk.setEnvanterKalemi(cihaz);
        sk.setIslemTarihi(LocalDateTime.now());
        sk.setIslemYapan(islemYapan);
        sk.setKategori(olayKategorisi);
        sk.setKategoriAdiSnapshot(kategoriAdiSnapshot);
        sk.setLokasyon(olayLokasyonu != null ? olayLokasyonu : cihaz.getLokasyon());
        sk.setLokasyonAdiSnapshot(lokasyonAdiSnapshot);
        sk.setAnaBirimLokasyon(anaBirim != null ? anaBirim : sk.getLokasyon());
        sk.setAnaBirimAdiSnapshot(anaBirimAdiSnapshot);
        sk.setLokasyonPathSnapshot(lokasyonPathSnapshot);
        sk.setKondisyonDegeri(cihaz.getDurumDegeri());
        sk.setKondisyonAdiSnapshot(cihaz.getKondisyon());
        sk.setDurumSonrasi(durumSonrasi);
        sk.setPersonel(hedefPersonel);
        sk.setPersonelAdiSnapshot(personelAdiSnapshot);
        sk.setGeldigiYer(request.getGeldigiYer());
        sk.setTeknisyenAdi(request.getTeknisyenAdi());
        sk.setGenelNot(request.getGenelNot());
        sk.setEbysEvrakNo(request.getEbysEvrakNo());
        sk.setEbysCevapNo(request.getEbysCevapNo());
        sk.setBildirimTarihi(request.getBildirimTarihi());
        sk.setBaslamaTarihi(request.getBaslamaTarihi());
        sk.setBitisTarihi(request.getBitisTarihi());

        if (yapilanIslemler != null) {
            for (ListeDegeri ld : yapilanIslemler) {
                sk.yapilanIslemEkle(ld, ld.getDeger());
            }
        }

        ServisKaydi kaydedilenServisKaydi = servisKaydiRepository.save(sk);

        // --- 2) Denetim İzi (Audit Ledger) Satırlarının Üretilmesi ---

        // 1) Birim/Altbirim (lokasyon)
        if (request.getBirimId() != null) {
            Location yeniBirim = locationRepository.findById(request.getBirimId())
                    .orElseThrow(() -> new RuntimeException("Hata: Birim bulunamadı!"));
            if (!yeniBirim.isAktif()) {
                throw new IllegalStateException("Hata: Seçilen lokasyon pasif durumdadır, yeni işlem yapılamaz.");
            }
            Location eskiBirim = cihaz.getLokasyon();
            if (eskiBirim == null || !Objects.equals(eskiBirim.getId(), yeniBirim.getId())) {
                EnvanterHareketi h = yeniAlanDegistiSatiri(cihaz, islemYapan, "Birim/Altbirim",
                        eskiBirim != null ? eskiBirim.getName() : "-", yeniBirim.getName(), yapilanIslemler);
                h.setEskiLokasyon(eskiBirim);
                h.setYeniLokasyon(yeniBirim);
                h.setServisKaydi(kaydedilenServisKaydi);
                sonKaydedilenHareket = envanterHareketiRepository.save(h);
                cihaz.setLokasyon(yeniBirim);
            }
        }

        // 2) Mevcut Durum
        if (request.getMevcutDurum() != null && !request.getMevcutDurum().isBlank()) {
            CihazDurumu yeniDurum = CihazDurumu.valueOf(request.getMevcutDurum().toUpperCase());
            CihazDurumu eskiDurum = cihaz.getDurum();
            if (eskiDurum != yeniDurum) {
                EnvanterHareketi h = yeniAlanDegistiSatiri(cihaz, islemYapan, "Mevcut Durum",
                        DURUM_ETIKETLERI.get(eskiDurum), DURUM_ETIKETLERI.get(yeniDurum), yapilanIslemler);
                h.setServisKaydi(kaydedilenServisKaydi);
                sonKaydedilenHareket = envanterHareketiRepository.save(h);
                cihaz.setDurum(yeniDurum);
            }
        }

        // 3) Zimmet Sahibi — sadece Mevcut Durum=Zimmetli (KULLANIMDA) iken anlamlı; başka
        // bir duruma geçildiğinde personel otomatik boşaltılır.
        if (request.getMevcutDurum() != null && !request.getMevcutDurum().isBlank()) {
            Personel yeniPersonel = null;
            if (cihaz.getDurum() == CihazDurumu.KULLANIMDA && request.getPersonelId() != null) {
                yeniPersonel = personelRepository.findById(request.getPersonelId())
                        .orElseThrow(() -> new RuntimeException("Hata: Personel bulunamadı!"));
                if (!yeniPersonel.isAktif()) {
                    throw new IllegalStateException("Hata: Seçilen personel pasif durumdadır, yeni işlem yapılamaz.");
                }
            }
            Personel eskiPersonel = cihaz.getZimmetliPersonel();
            Long eskiPersonelId = eskiPersonel != null ? eskiPersonel.getId() : null;
            Long yeniPersonelId = yeniPersonel != null ? yeniPersonel.getId() : null;
            if (!Objects.equals(eskiPersonelId, yeniPersonelId)) {
                String eskiAd = eskiPersonel != null ? eskiPersonel.getAd() + " " + eskiPersonel.getSoyad() : "Sahipsiz";
                String yeniAd = yeniPersonel != null ? yeniPersonel.getAd() + " " + yeniPersonel.getSoyad() : "Sahipsiz";
                EnvanterHareketi h = yeniAlanDegistiSatiri(cihaz, islemYapan, "Zimmet Sahibi", eskiAd, yeniAd, yapilanIslemler);
                h.setEskiPersonel(eskiPersonel);
                h.setYeniPersonel(yeniPersonel);
                h.setServisKaydi(kaydedilenServisKaydi);
                sonKaydedilenHareket = envanterHareketiRepository.save(h);
                cihaz.setZimmetliPersonel(yeniPersonel);
            }
        }

        // 4) Geldiği Yer (serbest metin, cihaz üzerindeki güncel değerle karşılaştırılır)
        String eskiGeldigiYer = cihaz.getGeldigiYer();
        String yeniGeldigiYer = request.getGeldigiYer();
        if (yeniGeldigiYer != null && !yeniGeldigiYer.isBlank() && !Objects.equals(eskiGeldigiYer, yeniGeldigiYer)) {
            EnvanterHareketi h = yeniAlanDegistiSatiri(cihaz, islemYapan, "Geldiği Yer",
                    eskiGeldigiYer != null ? eskiGeldigiYer : "-", yeniGeldigiYer, yapilanIslemler);
            h.setServisKaydi(kaydedilenServisKaydi);
            sonKaydedilenHareket = envanterHareketiRepository.save(h);
        }
        cihaz.setGeldigiYer(yeniGeldigiYer);

        // Cihazın güncel Durum/Zimmet Sahibi/Lokasyon'unu takılı bileşenlere yansıt
        bilesenleriEslestir(cihaz);

        // ---- Loglanmayan meta veriler: doğrudan güncel değer olarak yazılır ----
        cihaz.setTeknisyenAdi(request.getTeknisyenAdi());
        cihaz.setYapilanIslemlerNotu(yapilanIslemler.isEmpty() ? null
                : yapilanIslemler.stream().map(ListeDegeri::getDeger).sorted().collect(Collectors.joining(", ")));
        cihaz.setGenelNot(request.getGenelNot());
        cihaz.setEbysEvrakNo(request.getEbysEvrakNo());
        cihaz.setEbysCevapNo(request.getEbysCevapNo());
        cihaz.setBildirimTarihi(request.getBildirimTarihi());
        cihaz.setBaslamaTarihi(request.getBaslamaTarihi());
        cihaz.setBitisTarihi(request.getBitisTarihi());

        envanterKalemiRepository.save(cihaz);

        // ---- Kullanılan Sarf Malzeme/Parça: gerçek stok düşümü ----
        if (request.getKullanilanParcalar() != null) {
            for (ServisKaydiRequest.ParcaKalemi kalem : request.getKullanilanParcalar()) {
                if (kalem.getUrunKatalogId() == null || kalem.getAdet() == null || kalem.getAdet() < 1) continue;

                UrunKatalog urun = urunKatalogRepository.findById(kalem.getUrunKatalogId())
                        .orElseThrow(() -> new RuntimeException("Hata: " + kalem.getUrunKatalogId() + " ID'li ürün bulunamadı!"));
                int mevcutStok = urun.getStokAdedi() != null ? urun.getStokAdedi() : 0;
                if (kalem.getAdet() > mevcutStok) {
                    throw new IllegalStateException("Hata: \"" + urun.getAd() + "\" için yetersiz stok! Mevcut stok: " + mevcutStok);
                }
                urun.setStokAdedi(mevcutStok - kalem.getAdet());
                urunKatalogRepository.save(urun);

                EnvanterHareketi parcaHareketi = new EnvanterHareketi();
                parcaHareketi.setEnvanterKalemi(cihaz);
                parcaHareketi.setUrunKatalog(urun);
                parcaHareketi.setAdet(kalem.getAdet());
                parcaHareketi.setIslemTipi(IslemTipi.SARF_MALZEME_KULLANIMI);
                parcaHareketi.setIslemTarihi(LocalDateTime.now());
                parcaHareketi.setIslemYapan(islemYapan);
                parcaHareketi.setYapilanIslemDegerleri(yapilanIslemler);
                parcaHareketi.setServisKaydi(kaydedilenServisKaydi);
                sonKaydedilenHareket = envanterHareketiRepository.save(parcaHareketi);
            }
        }

        // Hiçbir alan gerçekten değişmediyse ama "Yapılan İşlemler" seçildiyse bağımsız satır aç
        if (sonKaydedilenHareket == null && !yapilanIslemler.isEmpty()) {
            EnvanterHareketi h = yeniAlanDegistiSatiri(cihaz, islemYapan, "Yapılan İşlem", null,
                    yapilanIslemler.stream().map(ListeDegeri::getDeger).collect(Collectors.joining(", ")),
                    yapilanIslemler);
            h.setServisKaydi(kaydedilenServisKaydi);
            sonKaydedilenHareket = envanterHareketiRepository.save(h);
        }

        return sonKaydedilenHareket;
    }

    @Override
    public List<EnvanterHareketi> hareketGecmisiniGetir(String barkod) {
        return envanterHareketiRepository.findByEnvanterKalemiBarkodOrderByIslemTarihiDesc(barkod);
    }

    @Override
    public List<EnvanterHareketi> tumHareketleriGetir() {
        return envanterHareketiRepository.findAllByOrderByIslemTarihiDesc();
    }

    @Override
    public List<EnvanterHareketi> hareketleriFiltrele(HareketFiltreRequest filtre) {
        List<Long> idler = envanterHareketiRepository.findAll(EnvanterHareketiSpecifications.filtrele(filtre))
                .stream().map(EnvanterHareketi::getId).toList();
        if (idler.isEmpty()) {
            return List.of();
        }
        // Yukarıdaki ilk sorgu, kök EnvanterHareketi kayıtlarını (ilişkileri fetch edilmemiş,
        // proxy'li halde) persistence context'e zaten kaydetmiş oluyor. entityManager.clear()
        // olmadan aşağıdaki @EntityGraph'lı sorgu bu ID'ler için "zaten yüklü" sayılan aynı
        // yönetilen nesneleri döndürür ve ilişkilerini eager fetch ile GÜNCELLEMEZ — sonuçta
        // JSON'a serileştirilirken hâlâ ilklendirilmemiş proxy'ler kalır. Bu yüzden ikinci
        // sorgudan önce context temizlenip kayıtlar sıfırdan (tam fetch edilmiş halde) yükleniyor.
        entityManager.clear();
        return envanterHareketiRepository.findByIdInOrderByIslemTarihiDesc(idler);
    }

    @Override
    @Transactional
    public EnvanterHareketi sarfMalzemeGonder(SarfMalzemeGonderRequest request) {
        UrunKatalog urun = urunKatalogRepository.findById(request.getUrunKatalogId())
                .orElseThrow(() -> new RuntimeException("Hata: " + request.getUrunKatalogId() + " ID'li ürün bulunamadı!"));

        if (urun.getKategori().getTip() != KategoriTipi.SARF_MALZEME) {
            throw new IllegalStateException("Hata: Sadece Sarf Malzeme kategorisindeki ürünler için stok gönderimi yapılabilir!");
        }

        int mevcutStok = urun.getStokAdedi() != null ? urun.getStokAdedi() : 0;
        if (request.getAdet() > mevcutStok) {
            throw new IllegalStateException("Hata: Yetersiz stok! Mevcut stok: " + mevcutStok);
        }

        Location hedefLokasyon = locationRepository.findById(request.getHedefLokasyonId())
                .orElseThrow(() -> new RuntimeException("Hata: Hedef lokasyon bulunamadı!"));
        if (!hedefLokasyon.isAktif()) {
            throw new IllegalStateException("Hata: Hedef lokasyon pasif durumdadır, yeni işlem yapılamaz.");
        }

        urun.setStokAdedi(mevcutStok - request.getAdet());
        urunKatalogRepository.save(urun);

        EnvanterHareketi hareket = new EnvanterHareketi();
        hareket.setUrunKatalog(urun);
        hareket.setAdet(request.getAdet());
        hareket.setYeniLokasyon(hedefLokasyon);
        hareket.setIslemTipi(IslemTipi.SARF_MALZEME_GONDERIMI);
        hareket.setIslemTarihi(LocalDateTime.now());
        hareket.setIslemYapan(aktifKullaniciyiGetir());
        hareket.setAciklama(request.getAciklama());

        return envanterHareketiRepository.save(hareket);
    }

    @Override
    @Transactional
    public EnvanterHareketi stokGirisiYap(StokGirisiRequest request) {
        UrunKatalog urun = urunKatalogRepository.findById(request.getUrunKatalogId())
                .orElseThrow(() -> new RuntimeException("Hata: " + request.getUrunKatalogId() + " ID'li ürün bulunamadı!"));

        if (urun.getKategori().getTip() != KategoriTipi.SARF_MALZEME) {
            throw new IllegalStateException("Hata: Sadece Sarf Malzeme kategorisindeki ürünlere stok girişi yapılabilir!");
        }

        int mevcutStok = urun.getStokAdedi() != null ? urun.getStokAdedi() : 0;
        urun.setStokAdedi(mevcutStok + request.getAdet());
        urunKatalogRepository.save(urun);

        EnvanterHareketi hareket = new EnvanterHareketi();
        hareket.setUrunKatalog(urun);
        hareket.setAdet(request.getAdet());
        hareket.setIslemTipi(IslemTipi.STOK_GIRISI);
        hareket.setIslemTarihi(LocalDateTime.now());
        hareket.setIslemYapan(aktifKullaniciyiGetir());
        hareket.setAciklama(request.getAciklama());

        return envanterHareketiRepository.save(hareket);
    }

    @Override
    @Transactional
    public EnvanterHareketi sarfMalzemeKullan(SarfMalzemeKullanRequest request) {
        UrunKatalog urun = urunKatalogRepository.findById(request.getUrunKatalogId())
                .orElseThrow(() -> new RuntimeException("Hata: " + request.getUrunKatalogId() + " ID'li ürün bulunamadı!"));

        if (urun.getKategori().getTip() != KategoriTipi.SARF_MALZEME) {
            throw new IllegalStateException("Hata: Sadece Sarf Malzeme kategorisindeki ürünler kullanılabilir!");
        }

        int mevcutStok = urun.getStokAdedi() != null ? urun.getStokAdedi() : 0;
        if (request.getAdet() > mevcutStok) {
            throw new IllegalStateException("Hata: Yetersiz stok! Mevcut stok: " + mevcutStok);
        }

        urun.setStokAdedi(mevcutStok - request.getAdet());
        urunKatalogRepository.save(urun);

        EnvanterHareketi hareket = new EnvanterHareketi();
        hareket.setUrunKatalog(urun);
        hareket.setAdet(request.getAdet());
        hareket.setIslemTipi(IslemTipi.SARF_MALZEME_KULLANIMI);
        hareket.setIslemTarihi(LocalDateTime.now());
        hareket.setIslemYapan(aktifKullaniciyiGetir());
        hareket.setAciklama(request.getAciklama());

        return envanterHareketiRepository.save(hareket);
    }
}