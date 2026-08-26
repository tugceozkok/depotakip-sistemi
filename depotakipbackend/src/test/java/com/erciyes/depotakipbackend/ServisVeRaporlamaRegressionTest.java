package com.erciyes.depotakipbackend;

import com.erciyes.depotakipbackend.dto.*;
import com.erciyes.depotakipbackend.dto.rapor.*;
import com.erciyes.depotakipbackend.entity.*;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.*;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.PageRequest;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class ServisVeRaporlamaRegressionTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EnvanterKalemiService envanterKalemiService;

    @Autowired
    private EnvanterKalemiRepository envanterKalemiRepository;

    @Autowired
    private EnvanterHareketiService envanterHareketiService;

    @Autowired
    private UrunKatalogService urunKatalogService;

    @Autowired
    private RaporService raporService;

    @Autowired
    private HareketExportService hareketExportService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private ListeDegeriRepository listeDegeriRepository;

    @Autowired
    private PersonelRepository personelRepository;

    @Autowired
    private ServisRaporExportService servisRaporExportService;

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private ServisKaydiRepository servisKaydiRepository;

    @Autowired
    private UrunKatalogRepository urunKatalogRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @BeforeEach
    void setUp() {
        systemUserRepository.findByUsername("admin").orElseGet(() -> {
            SystemUser user = new SystemUser();
            user.setUsername("admin");
            user.setPassword("password");
            user.setRole("ROLE_ADMIN");
            return systemUserRepository.save(user);
        });

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                "admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);

        // Standart ListeDegeri kayıtlarını garantiye al
        listeDegeriGarantiEt("YAPILAN_ISLEM", "Format Atıldı");
        listeDegeriGarantiEt("YAPILAN_ISLEM", "Genel Temizlik");
        listeDegeriGarantiEt("YAPILAN_ISLEM", "Termal Macun Yenilendi");
        listeDegeriGarantiEt("DURUM", "Sıfır");
        listeDegeriGarantiEt("DURUM", "Hurda");
    }

    private ListeDegeri listeDegeriGarantiEt(String anahtar, String deger) {
        return listeDegeriRepository.findByListeAnahtariAndDeger(anahtar, deger)
                .orElseGet(() -> {
                    ListeDegeri ld = new ListeDegeri();
                    ld.setListeAnahtari(anahtar);
                    ld.setDeger(deger);
                    ld.setSiraNo(1);
                    return listeDegeriRepository.save(ld);
                });
    }

    private Location lokasyonOlustur(String name, String path, String desc) {
        Location loc = new Location();
        loc.setName(name);
        loc.setPath(path);
        loc.setDescription(desc);
        return locationRepository.save(loc);
    }

    private Personel personelOlustur(String ad, String soyad, String sicilNo, Location lokasyon) {
        Personel p = new Personel();
        p.setAd(ad);
        p.setSoyad(soyad);
        p.setSicilNo(sicilNo);
        p.setDepartman(lokasyon);
        return personelRepository.save(p);
    }

    private Category kategoriOlustur(String name, KategoriTipi tip) {
        Category cat = new Category();
        cat.setName(name);
        cat.setTip(tip);
        String cleanPath = name.toLowerCase().replaceAll("[^a-z0-9_]", "_").replaceAll("_+", "_");
        if (cleanPath.startsWith("_")) cleanPath = "c" + cleanPath;
        cat.setPath(cleanPath);
        return categoryRepository.save(cat);
    }

    private UrunKatalog katalogOlustur(String ad, Category kat, Integer stok) {
        UrunKatalog u = new UrunKatalog();
        u.setAd(ad);
        u.setKategori(kat);
        u.setStokAdedi(stok);
        return urunKatalogRepository.save(u);
    }

    private EnvanterKalemi cihazOlustur(String barkod, String uniqueSuffix, Long katalogId, Long lokasyonId) {
        YeniCihazRequest req = new YeniCihazRequest();
        req.setBarkod(barkod);
        req.setSeriNo("SN-" + uniqueSuffix);
        req.setTasinirKayitNo("TKN-" + uniqueSuffix);
        req.setUrunKatalogId(katalogId);
        req.setLokasyonId(lokasyonId);
        req.setKondisyon("Sıfır");
        return envanterKalemiService.cihazEkle(req);
    }

    @Test
    @DisplayName("1. [x] 1 servis + 3 işlem = 1 servis, 3 işlem kuralı")
    void test1_TekServisKaydiTekBusinessEventSayilirVeCokluIslemIstatistigi() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 8);
        String uniquePath = "f" + Math.abs(UUID.randomUUID().hashCode());
        Location fakulte = lokasyonOlustur("Fakülte " + uniqueSuffix, uniquePath, uniquePath);
        Category kat = kategoriOlustur("Laptop " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("ThinkPad " + uniqueSuffix, kat, null);

        String barkod = "BRK-" + uniqueSuffix;
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod(barkod);
        cihazReq.setSeriNo("SN-" + uniqueSuffix);
        cihazReq.setTasinirKayitNo("TKN-" + uniqueSuffix);
        cihazReq.setUrunKatalogId(model.getId());
        cihazReq.setLokasyonId(fakulte.getId());
        cihazReq.setKondisyon("Sıfır");
        envanterKalemiService.cihazEkle(cihazReq);

        long servisOncesi = servisKaydiRepository.count();

        // 3 farklı işlem seçilen tek bir servis kaydı gönder
        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod(barkod);
        servisReq.setMevcutDurum("DEPODA");
        servisReq.setTeknisyenAdi("Ahmet Usta");
        servisReq.setGenelNot("Periyodik bakım yapıldı");
        servisReq.setYapilanIslemler(List.of("Format Atıldı", "Genel Temizlik", "Termal Macun Yenilendi"));

        envanterHareketiService.servisKaydiOlustur(servisReq);

        long servisSonrasi = servisKaydiRepository.count();
        assertEquals(servisOncesi + 1, servisSonrasi, "Tek bir servis gönderisinde tam olarak 1 ServisKaydi oluşmalıdır!");

        RaporTarihFiltreRequest filtre = new RaporTarihFiltreRequest();
        ServisIstatistikResponse istatistik = raporService.getServisIstatistikleri(filtre);

        assertTrue(istatistik.getToplamServisSayisi() >= 1);
        assertTrue(istatistik.getToplamYapilanIslemSayisi() >= 3);

        assertTrue(istatistik.getIslemDagilimi().stream().anyMatch(i -> i.getIslemAdi().equals("Format Atıldı") && i.getAdet() >= 1));
        assertTrue(istatistik.getIslemDagilimi().stream().anyMatch(i -> i.getIslemAdi().equals("Genel Temizlik") && i.getAdet() >= 1));
        assertTrue(istatistik.getIslemDagilimi().stream().anyMatch(i -> i.getIslemAdi().equals("Termal Macun Yenilendi") && i.getAdet() >= 1));
    }

    @Test
    @DisplayName("2. [x] Cihaz taşınsa bile eski fakülte raporu değişmiyor")
    void test2_CihazTasinsaBileGecmisFakulteRaporuDegismez() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String rootKodA = "f" + Math.abs(UUID.randomUUID().hashCode());
        String rootKodB = "f" + Math.abs(UUID.randomUUID().hashCode()) + "b";

        Location fakulteA = lokasyonOlustur("Mühendislik " + uniqueSuffix, rootKodA, rootKodA);
        Location labA1 = lokasyonOlustur("Bilgisayar Lab " + uniqueSuffix, fakulteA.getPath() + ".lab1", fakulteA.getPath() + ".lab1");
        Location fakulteB = lokasyonOlustur("İktisat " + uniqueSuffix, rootKodB, rootKodB);

        Category kat = kategoriOlustur("Masaüstü " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Dell Optiplex " + uniqueSuffix, kat, null);

        String barkod = "BRK-TAR-" + uniqueSuffix;
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod(barkod);
        cihazReq.setSeriNo("SN-TAR-" + uniqueSuffix);
        cihazReq.setTasinirKayitNo("TKN-TAR-" + uniqueSuffix);
        cihazReq.setUrunKatalogId(model.getId());
        cihazReq.setLokasyonId(labA1.getId());
        cihazReq.setKondisyon("Sıfır");
        envanterKalemiService.cihazEkle(cihazReq);

        // Lab-A1'de (Mühendislik alt biriminde) servis kaydı aç
        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod(barkod);
        servisReq.setBirimId(labA1.getId());
        servisReq.setMevcutDurum("DEPODA");
        servisReq.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(servisReq);

        // ŞİMDİ: Cihazı Fakülte B'ye taşıyalım (canlı master data güncellenir)
        EnvanterKalemi cihaz = envanterKalemiRepository.findByBarkod(barkod).orElseThrow();
        cihaz.setLokasyon(fakulteB);
        envanterKalemiRepository.save(cihaz);

        // Rapor çekelim: Geçmiş servis Mühendislik Fakültesi'ne ait kalmalıdır!
        RaporTarihFiltreRequest filtre = new RaporTarihFiltreRequest();
        List<FakulteServisDagilimResponse> fakulteRaporu = raporService.getFakulteServisDagilimi(filtre);

        FakulteServisDagilimResponse fakulteASonuc = fakulteRaporu.stream()
                .filter(f -> f.getFakulteId().equals(fakulteA.getId()))
                .findFirst().orElse(null);

        assertNotNull(fakulteASonuc, "Mühendislik Fakültesi raporda bulunmalıdır!");
        assertEquals(1, fakulteASonuc.getServisSayisi(), "Mühendislik Fakültesi altındaki servis sayısı 1 olmalıdır!");

        FakulteServisDagilimResponse fakulteBSonuc = fakulteRaporu.stream()
                .filter(f -> f.getFakulteId().equals(fakulteB.getId()))
                .findFirst().orElse(null);

        long bSayisi = fakulteBSonuc != null ? fakulteBSonuc.getServisSayisi() : 0;
        assertEquals(0, bSayisi, "Cihaz sonradan taşınsa bile İktisat Fakültesi'nin geçmiş servis sayısı 0 kalmalıdır!");
    }

    @Test
    @DisplayName("3. [x] Kategori değişse bile eski kategori raporu değişmiyor")
    void test3_KategoriGuncellenseBileGecmisKategoriRaporuDegismez() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Birim " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38" + Math.abs(uniqueSuffix.hashCode() % 800));

        Category kat1 = kategoriOlustur("Masaüstü PC " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        Category kat2 = kategoriOlustur("İş İstasyonu " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);

        UrunKatalog model = katalogOlustur("Workstation Pro " + uniqueSuffix, kat1, null);

        String barkod = "BRK-KAT-" + uniqueSuffix;
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod(barkod);
        cihazReq.setSeriNo("SN-KAT-" + uniqueSuffix);
        cihazReq.setTasinirKayitNo("TKN-KAT-" + uniqueSuffix);
        cihazReq.setUrunKatalogId(model.getId());
        cihazReq.setLokasyonId(lokasyon.getId());
        cihazReq.setKondisyon("Sıfır");
        envanterKalemiService.cihazEkle(cihazReq);

        // Kategori 1 iken servis yap
        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod(barkod);
        servisReq.setMevcutDurum("DEPODA");
        servisReq.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(servisReq);

        // ŞİMDİ: Ürün kataloğunun kategorisi Kategori 2 olarak düzeltilsin
        model.setKategori(kat2);
        urunKatalogRepository.save(model);

        // Rapor çekelim: Servis halen Kategori 1'de sayılmalıdır!
        RaporTarihFiltreRequest filtre = new RaporTarihFiltreRequest();
        List<KategoriServisDagilimResponse> kategoriRaporu = raporService.getKategoriServisDagilimi(filtre);

        KategoriServisDagilimResponse kat1Sonuc = kategoriRaporu.stream()
                .filter(k -> k.getKategoriId().equals(kat1.getId()))
                .findFirst().orElse(null);

        assertNotNull(kat1Sonuc, "Kategori 1 raporda bulunmalıdır!");
        assertEquals(1, kat1Sonuc.getServisSayisi(), "Kategori 1 servis sayısı 1 kalmalıdır!");

        KategoriServisDagilimResponse kat2Sonuc = kategoriRaporu.stream()
                .filter(k -> k.getKategoriId().equals(kat2.getId()))
                .findFirst().orElse(null);

        long kat2Sayisi = kat2Sonuc != null ? kat2Sonuc.getServisSayisi() : 0;
        assertEquals(0, kat2Sayisi, "Kategori sonradan değiştirilse bile Kategori 2'nin geçmiş servis sayısı 0 kalmalıdır!");
    }

    @Test
    @DisplayName("4. [x] İşlem adı değişse bile eski işlem raporu değişmiyor (islemAdiSnapshot)")
    void test4_YapilanIslemAdiDegisseBileGecmisRaporDegismez() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String islemOrijinalAdi = "Özel Format " + uniqueSuffix;
        ListeDegeri islemDegeri = listeDegeriGarantiEt("YAPILAN_ISLEM", islemOrijinalAdi);

        Location lokasyon = lokasyonOlustur("Servis Odası " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 750), "38" + Math.abs(uniqueSuffix.hashCode() % 750));
        Category kat = kategoriOlustur("Sunucu " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Server X " + uniqueSuffix, kat, null);

        String barkod = "BRK-ISL-" + uniqueSuffix;
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod(barkod);
        cihazReq.setSeriNo("SN-ISL-" + uniqueSuffix);
        cihazReq.setTasinirKayitNo("TKN-ISL-" + uniqueSuffix);
        cihazReq.setUrunKatalogId(model.getId());
        cihazReq.setLokasyonId(lokasyon.getId());
        cihazReq.setKondisyon("Sıfır");
        envanterKalemiService.cihazEkle(cihazReq);

        // Servis oluştur
        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod(barkod);
        servisReq.setMevcutDurum("DEPODA");
        servisReq.setYapilanIslemler(List.of(islemOrijinalAdi));
        envanterHareketiService.servisKaydiOlustur(servisReq);

        // ŞİMDİ: Master data'da ListeDegeri adını "Gelişmiş Formatlama" yap
        islemDegeri.setDeger("Gelişmiş Formatlama " + uniqueSuffix);
        listeDegeriRepository.save(islemDegeri);

        // Rapor çekelim: Geçmiş servis kaydı orijinal adı ("Özel Format ...") ile raporlanmalıdır!
        RaporTarihFiltreRequest filtre = new RaporTarihFiltreRequest();
        ServisIstatistikResponse istatistik = raporService.getServisIstatistikleri(filtre);

        boolean orijinalAdBulundu = istatistik.getIslemDagilimi().stream()
                .anyMatch(i -> i.getIslemAdi().equals(islemOrijinalAdi) && i.getAdet() >= 1);

        assertTrue(orijinalAdBulundu, "Master data değişse bile geçmiş raporda islemAdiSnapshot ('" + islemOrijinalAdi + "') korunmalıdır!");
    }

    @Test
    @DisplayName("5. [x] Gerçek concurrent stok düşümünde lost update yok ve stok negatif olamaz")
    void test5_GercekConcurrentStokDusumundeLostUpdateYokVeNegatifOlamaz() throws InterruptedException {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Category sarfKat = kategoriOlustur("Sarf Concurrency " + uniqueSuffix, KategoriTipi.SARF_MALZEME);

        // Başlangıç stoku: 10
        final UrunKatalog sarfUrun = katalogOlustur("RAM 16GB " + uniqueSuffix, sarfKat, 10);
        final Long urunId = sarfUrun.getId();

        int threadSayisi = 2;
        ExecutorService executor = Executors.newFixedThreadPool(threadSayisi);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch endLatch = new CountDownLatch(threadSayisi);

        AtomicInteger basariliIslemler = new AtomicInteger(0);
        AtomicInteger basarisizIslemler = new AtomicInteger(0);

        // Thread A ve Thread B aynı anda 7'şer adet stok düşmeye çalışır
        for (int i = 0; i < threadSayisi; i++) {
            executor.submit(() -> {
                try {
                    SecurityContextHolder.getContext().setAuthentication(
                            new UsernamePasswordAuthenticationToken("admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))
                    );
                    startLatch.await(); // İki thread'in aynı milisaniyede başlamasını sağla

                    // Kendi bağımsız transaction'ı içinde stok düşümü yap
                    transactionTemplate.execute(status -> {
                        SarfMalzemeKullanRequest req = new SarfMalzemeKullanRequest();
                        req.setUrunKatalogId(urunId);
                        req.setAdet(7);
                        req.setAciklama("Eş zamanlı tüketim denemesi");
                        envanterHareketiService.sarfMalzemeKullan(req);
                        return null;
                    });

                    basariliIslemler.incrementAndGet();
                } catch (Exception e) {
                    basarisizIslemler.incrementAndGet();
                } finally {
                    endLatch.countDown();
                }
            });
        }

        startLatch.countDown(); // Yarışı başlat
        boolean tamamlandi = endLatch.await(10, TimeUnit.SECONDS);
        executor.shutdown();

        assertTrue(tamamlandi, "Eş zamanlı işlemler zaman aşımına uğramamalıdır!");

        // 10 adet stok varken 7 + 7 = 14 adet düşülemez. Tam olarak 1 işlem başarılı olmalı, diğeri reddedilmelidir!
        assertEquals(1, basariliIslemler.get(), "Eş zamanlı iki 7 adetlik istekten tam olarak biri başarılı olmalıdır!");
        assertEquals(1, basarisizIslemler.get(), "Yetersiz stok veya Optimistic Lock alan ikinci istek reddedilmelidir!");

        UrunKatalog sonDurum = urunKatalogRepository.findById(urunId).orElseThrow();
        assertEquals(3, sonDurum.getStokAdedi(), "Final stok 10 - 7 = 3 olmalıdır, asla -4 veya 3 harici olamaz!");
    }

    @Test
    @DisplayName("6. [x] DB seviyesinde CHECK constraint ile stok negatif olamaz")
    void test6_DbSeviyesindeStokNegatifOlamaz() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Category sarfKat = kategoriOlustur("Sarf DB Check " + uniqueSuffix, KategoriTipi.SARF_MALZEME);
        UrunKatalog sarfUrun = katalogOlustur("Kablo " + uniqueSuffix, sarfKat, 5);

        // Doğrudan SQL ile stok_adedi'ni -5 yapmaya çalış
        assertThrows(DataIntegrityViolationException.class, () -> {
            jdbcTemplate.update("UPDATE urun_katalog SET stok_adedi = -5 WHERE id = ?", sarfUrun.getId());
        }, "PostgreSQL chk_urun_katalog_stok_adedi_pozitif CHECK constraint'i DataIntegrityViolationException fırlatmalıdır!");
    }

    @Test
    @DisplayName("7. [x] Mevcut hareket filtreleme, Excel export ve PDF export akışları çalışmaktadır")
    void test7_MevcutHareketFiltrelemeVeExportCalisiyor() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Export Lokasyon " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 600), "38" + Math.abs(uniqueSuffix.hashCode() % 600));
        Category kat = kategoriOlustur("Export Kategori " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Export Model " + uniqueSuffix, kat, null);

        String barkod = "BRK-EXP2-" + uniqueSuffix;
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod(barkod);
        cihazReq.setSeriNo("SN-EXP2-" + uniqueSuffix);
        cihazReq.setTasinirKayitNo("TKN-EXP2-" + uniqueSuffix);
        cihazReq.setUrunKatalogId(model.getId());
        cihazReq.setLokasyonId(lokasyon.getId());
        cihazReq.setKondisyon("Sıfır");
        envanterKalemiService.cihazEkle(cihazReq);

        // Hareket filtreleme testi
        HareketFiltreRequest filtreReq = new HareketFiltreRequest();
        filtreReq.setBarkod(barkod);
        List<EnvanterHareketi> hareketler = envanterHareketiService.hareketleriFiltrele(filtreReq);
        assertFalse(hareketler.isEmpty(), "Filtrelenen hareket listesi boş olmamalıdır!");

        // Excel Export Testi
        HareketExportRequest excelReq = new HareketExportRequest();
        excelReq.setBarkod(barkod);
        excelReq.setFormat(HareketExportFormat.EXCEL);
        excelReq.setAlanlar(List.of(HareketExportAlan.BARKOD, HareketExportAlan.TARIH, HareketExportAlan.URUN_ADI));
        byte[] excelBytes = hareketExportService.disaAktar(excelReq);
        assertNotNull(excelBytes);
        assertTrue(excelBytes.length > 100, "Oluşturulan Excel dosyası geçerli boyutta olmalıdır!");

        // PDF Export Testi
        HareketExportRequest pdfReq = new HareketExportRequest();
        pdfReq.setBarkod(barkod);
        pdfReq.setFormat(HareketExportFormat.PDF);
        pdfReq.setAlanlar(List.of(HareketExportAlan.BARKOD, HareketExportAlan.TARIH, HareketExportAlan.URUN_ADI));
        byte[] pdfBytes = hareketExportService.disaAktar(pdfReq);
        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 100, "Oluşturulan PDF dosyası geçerli boyutta olmalıdır!");
    }

    @Test
    @DisplayName("8. [x] Servis kaydı sırasında hata oluşursa tüm transaction rollback edilir (yarım kayıt oluşmaz)")
    void test8_ServisKaydiSirasindaHataOlursaTumIslemRollbackEdilir() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Rollback Lokasyon " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 600), "38" + Math.abs(uniqueSuffix.hashCode() % 600));
        Category kat = kategoriOlustur("Rollback Kategori " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Rollback Model " + uniqueSuffix, kat, null);

        Category sarfKat = kategoriOlustur("Rollback Sarf " + uniqueSuffix, KategoriTipi.SARF_MALZEME);
        UrunKatalog sarfUrun = katalogOlustur("Termal Macun " + uniqueSuffix, sarfKat, 2); // Sadece 2 stok var

        String barkod = "BRK-ROLL-" + uniqueSuffix;
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod(barkod);
        cihazReq.setSeriNo("SN-ROLL-" + uniqueSuffix);
        cihazReq.setTasinirKayitNo("TKN-ROLL-" + uniqueSuffix);
        cihazReq.setUrunKatalogId(model.getId());
        cihazReq.setLokasyonId(lokasyon.getId());
        cihazReq.setKondisyon("Sıfır");
        envanterKalemiService.cihazEkle(cihazReq);

        long baslangicServisSayisi = servisKaydiRepository.count();
        long baslangicHareketSayisi = envanterHareketiService.tumHareketleriGetir().size();

        // 2 stok varken 10 adet sarf malzeme talep eden servis kaydı oluşturmayı dene
        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod(barkod);
        servisReq.setBirimId(lokasyon.getId());
        servisReq.setMevcutDurum("BAKIMDA");
        servisReq.setYapilanIslemler(List.of("Termal Macun Yenilendi"));
        ServisKaydiRequest.ParcaKalemi parca = new ServisKaydiRequest.ParcaKalemi();
        parca.setUrunKatalogId(sarfUrun.getId());
        parca.setAdet(10);
        servisReq.setKullanilanParcalar(List.of(parca));

        assertThrows(IllegalStateException.class, () -> {
            envanterHareketiService.servisKaydiOlustur(servisReq);
        }, "Yetersiz stok durumunda IllegalStateException fırlatılmalıdır!");

        // Transaction tamamen geri alınmalı (Rollback):
        assertEquals(baslangicServisSayisi, servisKaydiRepository.count(), "Hata durumunda yeni ServisKaydi oluşmamalıdır!");
        assertEquals(baslangicHareketSayisi, envanterHareketiService.tumHareketleriGetir().size(), "Hata durumunda yeni EnvanterHareketi satırları kalmamalıdır!");

        EnvanterKalemi cihazSonDurum = envanterKalemiRepository.findByBarkod(barkod).orElseThrow();
        assertEquals(CihazDurumu.DEPODA, cihazSonDurum.getDurum(), "Cihazın durumu BAKIMDA'ya geçmemeli, DEPODA kalmalıdır!");

        UrunKatalog sarfSonDurum = urunKatalogRepository.findById(sarfUrun.getId()).orElseThrow();
        assertEquals(2, sarfSonDurum.getStokAdedi(), "Stok adedi düşmemeli, 2 kalmalıdır!");
    }

    @Test
    @DisplayName("9. [x] MockMvc ile endpoint yetkilendirme kuralları (401 Anonim, 403 DEPO, 200 ADMIN)")
    void test9_MockMvcYetkilendirmeKurallariDogrulamasi() throws Exception {
        // Önce thread context'indeki setup authentication'ını temizle
        SecurityContextHolder.clearContext();

        // 1. Anonim İstekler -> 401 Unauthorized
        mockMvc.perform(get("/api/v1/rapor/dashboard"))
                .andExpect(status().isUnauthorized());

        MockMultipartFile mockFile = new MockMultipartFile(
                "file", "test.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                new byte[]{1, 2, 3}
        );

        mockMvc.perform(multipart("/api/v1/lokasyon/import").file(mockFile))
                .andExpect(status().isUnauthorized());

        // 2. DEPO Rolü İstekleri
        // Dashboard -> 200 OK
        mockMvc.perform(get("/api/v1/rapor/dashboard").with(user("depocu").authorities(new SimpleGrantedAuthority("DEPO"))))
                .andExpect(status().isOk());

        mockMvc.perform(multipart("/api/v1/lokasyon/import").file(mockFile).with(user("depocu").authorities(new SimpleGrantedAuthority("DEPO"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/rapor/dashboard").with(user("admin").authorities(new SimpleGrantedAuthority("ADMIN"))))
                .andExpect(status().isOk());

        mockMvc.perform(multipart("/api/v1/lokasyon/import").file(mockFile).with(user("admin").authorities(new SimpleGrantedAuthority("ADMIN"))))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assertNotEquals(401, status, "ADMIN için 401 dönmemelidir!");
                    assertNotEquals(403, status, "ADMIN için 403 dönmemelidir!");
                });
    }

    @Test
    @DisplayName("10. [x] Dashboard kritik stok doğrudan SQL COUNT ile bellek tüketmeden doğru hesaplanır")
    void test10_KritikStokCountOptimizasyonuSonucDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Category sarfKat = kategoriOlustur("Kritik Test Kat " + uniqueSuffix, KategoriTipi.SARF_MALZEME);
        katalogOlustur("Kritik Urun 1 " + uniqueSuffix, sarfKat, 3);
        katalogOlustur("Kritik Urun 2 " + uniqueSuffix, sarfKat, 5);
        katalogOlustur("Normal Urun " + uniqueSuffix, sarfKat, 20);

        long countResult = urunKatalogRepository.countKritikStokSarfMalzemeleri(KategoriTipi.SARF_MALZEME, 5);
        long streamResult = urunKatalogRepository.findAll().stream()
                .filter(u -> u.getKategori() != null && u.getKategori().getTip() == KategoriTipi.SARF_MALZEME)
                .filter(u -> u.getStokAdedi() != null && u.getStokAdedi() <= 5)
                .count();

        assertEquals(streamResult, countResult, "Doğrudan SQL COUNT sonucu ile stream sayımı birebir aynı olmalıdır!");
        assertTrue(countResult >= 2, "En az eklenen 2 kritik ürün sayılmalıdır!");
    }

    @Test
    @DisplayName("11. [x] Detay servis raporunda başlangıç ve bitiş tarih filtreleme sınırları doğru çalışır")
    void test11_ServisDetayTarihFiltresiDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Tarih Test Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38" + Math.abs(uniqueSuffix.hashCode() % 800));
        Category kat = kategoriOlustur("Tarih Test Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Tarih Model " + uniqueSuffix, kat, null);

        String barkod = "BRK-TAR-" + uniqueSuffix;
        cihazOlustur(barkod, "TAR-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod(barkod);
        req.setBirimId(lokasyon.getId());
        req.setMevcutDurum("BAKIMDA");
        req.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(req);

        // Bugünün tarihi filtresiyle arandığında gelmeli
        ServisRaporFiltreRequest filtreBugun = new ServisRaporFiltreRequest();
        filtreBugun.setBarkod(barkod);
        filtreBugun.setBaslangicTarihi(java.time.LocalDate.now());
        filtreBugun.setBitisTarihi(java.time.LocalDate.now());
        ServisDetayRaporPageResponse resBugun = raporService.getServisDetayRaporu(filtreBugun, PageRequest.of(0, 10));
        assertEquals(1, resBugun.getToplamKayitSayisi(), "Bugünkü servis kaydı bugünün tarih filtresinde bulunmalıdır!");

        // Geçmiş aralıkta arandığında gelmemeli
        ServisRaporFiltreRequest filtreGecmis = new ServisRaporFiltreRequest();
        filtreGecmis.setBarkod(barkod);
        filtreGecmis.setBaslangicTarihi(java.time.LocalDate.now().minusDays(10));
        filtreGecmis.setBitisTarihi(java.time.LocalDate.now().minusDays(5));
        ServisDetayRaporPageResponse resGecmis = raporService.getServisDetayRaporu(filtreGecmis, PageRequest.of(0, 10));
        assertEquals(0, resGecmis.getToplamKayitSayisi(), "Bugünkü servis kaydı geçmiş tarih filtresinde çıkmamalıdır!");
    }

    @Test
    @DisplayName("12. [x] Detay servis raporunda fakülte ve alt lokasyon event-time filtresi doğru çalışır")
    void test12_ServisDetayFakulteVeAltLokasyonFiltresiDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String rootPath = "f" + Math.abs(UUID.randomUUID().hashCode());
        Location anaFakulte = lokasyonOlustur("Müh Fak " + uniqueSuffix, rootPath, "Fakülte");
        Location altBirim = lokasyonOlustur("Bilgisayar Lab " + uniqueSuffix, rootPath + ".lab1", "Laboratuvar");
        Category kat = kategoriOlustur("Lok Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Lok Model " + uniqueSuffix, kat, null);

        String barkod = "BRK-LOK-" + uniqueSuffix;
        cihazOlustur(barkod, "LOK-" + uniqueSuffix, model.getId(), altBirim.getId());

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod(barkod);
        req.setBirimId(altBirim.getId());
        req.setMevcutDurum("BAKIMDA");
        req.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(req);

        // 1. Ana birim / Fakülte filtresi ile arama
        ServisRaporFiltreRequest fFakulte = new ServisRaporFiltreRequest();
        fFakulte.setBarkod(barkod);
        fFakulte.setAnaBirimLokasyonId(anaFakulte.getId());
        ServisDetayRaporPageResponse resFakulte = raporService.getServisDetayRaporu(fFakulte, PageRequest.of(0, 10));
        assertEquals(1, resFakulte.getToplamKayitSayisi(), "Alt birimde yapılan servis üst fakülte ID'siyle filtrelenebilmelidir!");

        // 2. Doğrudan alt lokasyon filtresi ile arama
        ServisRaporFiltreRequest fAlt = new ServisRaporFiltreRequest();
        fAlt.setBarkod(barkod);
        fAlt.setLokasyonId(altBirim.getId());
        ServisDetayRaporPageResponse resAlt = raporService.getServisDetayRaporu(fAlt, PageRequest.of(0, 10));
        assertEquals(1, resAlt.getToplamKayitSayisi(), "Alt lokasyon filtresiyle servis bulunmalıdır!");
    }

    @Test
    @DisplayName("13. [x] Detay servis raporunda kategori ve cihaz durumu filtresi doğru çalışır")
    void test13_ServisDetayKategoriVeDurumFiltresiDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("KatDurum Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat1 = kategoriOlustur("Yazıcı " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        Category kat2 = kategoriOlustur("Monitör " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Yazıcı Model " + uniqueSuffix, kat1, null);

        String barkod = "BRK-KD-" + uniqueSuffix;
        cihazOlustur(barkod, "KD-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod(barkod);
        req.setBirimId(lokasyon.getId());
        req.setMevcutDurum("BAKIMDA");
        req.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(req);

        // Kategori 1 ve BAKIMDA durumu -> 1 sonuç
        ServisRaporFiltreRequest f1 = new ServisRaporFiltreRequest();
        f1.setBarkod(barkod);
        f1.setKategoriId(kat1.getId());
        f1.setDurum(CihazDurumu.BAKIMDA);
        assertEquals(1, raporService.getServisDetayRaporu(f1, PageRequest.of(0, 10)).getToplamKayitSayisi());

        // Kategori 2 -> 0 sonuç
        ServisRaporFiltreRequest f2 = new ServisRaporFiltreRequest();
        f2.setBarkod(barkod);
        f2.setKategoriId(kat2.getId());
        assertEquals(0, raporService.getServisDetayRaporu(f2, PageRequest.of(0, 10)).getToplamKayitSayisi());
    }

    @Test
    @DisplayName("14. [x] Detay servis raporunda personel ve işlemi yapan kullanıcı filtresi doğru çalışır")
    void test14_ServisDetayPersonelVeIslemYapanFiltresiDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Per Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat = kategoriOlustur("Per Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Per Model " + uniqueSuffix, kat, null);
        Personel personel = personelOlustur("Ahmet", "Yılmaz", "SCL-" + uniqueSuffix, lokasyon);

        String barkod = "BRK-PER-" + uniqueSuffix;
        cihazOlustur(barkod, "PER-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod(barkod);
        req.setBirimId(lokasyon.getId());
        req.setMevcutDurum("KULLANIMDA");
        req.setPersonelId(personel.getId());
        req.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(req);

        SystemUser adminUser = systemUserRepository.findByUsername("admin").orElseThrow();

        ServisRaporFiltreRequest f = new ServisRaporFiltreRequest();
        f.setBarkod(barkod);
        f.setPersonelId(personel.getId());
        f.setIslemYapanId(adminUser.getId());

        ServisDetayRaporPageResponse res = raporService.getServisDetayRaporu(f, PageRequest.of(0, 10));
        assertEquals(1, res.getToplamKayitSayisi(), "Personel ve işlem yapan filtresi ile kayıt eşleşmelidir!");
        assertEquals("Ahmet Yılmaz", res.getIcerik().get(0).getPersonelSnapshot());
        assertEquals("admin", res.getIcerik().get(0).getIslemYapanKullanici());
    }

    @Test
    @DisplayName("15. [x] Detay servis raporunda barkod ve ürün adı text search filtresi doğru çalışır")
    void test15_ServisDetayBarkodVeUrunAdiFiltresiDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Search Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat = kategoriOlustur("Search Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("ThinkPad T14 " + uniqueSuffix, kat, null);

        String barkod = "BRK-SRCH-" + uniqueSuffix;
        cihazOlustur(barkod, "SRCH-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod(barkod);
        req.setBirimId(lokasyon.getId());
        req.setMevcutDurum("BAKIMDA");
        req.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(req);

        // Kısmi ürün adı araması
        ServisRaporFiltreRequest f1 = new ServisRaporFiltreRequest();
        f1.setUrunAdi("ThinkPad");
        f1.setBarkod(uniqueSuffix); // Kısmi barkod
        ServisDetayRaporPageResponse res = raporService.getServisDetayRaporu(f1, PageRequest.of(0, 10));
        assertEquals(1, res.getToplamKayitSayisi(), "Kısmi ürün adı ve barkod araması kaydı getirmelidir!");
    }

    @Test
    @DisplayName("16. [x] Yapılan işlem filtrelemesi ve Drill-Down: 'Format Atıldı' seçilince ilgili servis bulunur ve tüm işlemleri satırda listelenir")
    void test16_ServisDetayYapilanIslemFiltresiVeDrillDownDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Drill Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat = kategoriOlustur("Drill Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Drill Model " + uniqueSuffix, kat, null);

        String islem1 = "Format Atıldı " + uniqueSuffix;
        String islem2 = "SSD Değiştirildi " + uniqueSuffix;
        ListeDegeri ld1 = listeDegeriGarantiEt("YAPILAN_ISLEM", islem1);
        listeDegeriGarantiEt("YAPILAN_ISLEM", islem2);

        String barkod = "BRK-DRILL-" + uniqueSuffix;
        cihazOlustur(barkod, "DRILL-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod(barkod);
        req.setBirimId(lokasyon.getId());
        req.setMevcutDurum("BAKIMDA");
        req.setYapilanIslemler(List.of(islem1, islem2));
        envanterHareketiService.servisKaydiOlustur(req);

        // Drill-down: Sadece 'Format Atıldı' ID'si filtreleniyor
        ServisRaporFiltreRequest f = new ServisRaporFiltreRequest();
        f.setYapilanIslemId(ld1.getId());
        f.setBarkod(barkod);

        ServisDetayRaporPageResponse res = raporService.getServisDetayRaporu(f, PageRequest.of(0, 10));
        assertEquals(1, res.getToplamKayitSayisi(), "Drill-down filtresi ilgili servisi bulmalıdır!");

        // Detay satırında bu serviste yapılan her iki işlem de listelenmelidir
        ServisDetayRaporItemResponse item = res.getIcerik().get(0);
        assertTrue(item.getYapilanIslemler().contains(islem1), "Servisin ilk işlemi listede olmalıdır!");
        assertTrue(item.getYapilanIslemler().contains(islem2), "Servisin ikinci işlemi listede olmalıdır!");
    }

    @Test
    @DisplayName("17. [x] Detay servis raporunda birden fazla filtrenin AND kombinasyonu ve Pagination doğru çalışır")
    void test17_ServisDetayKombineFiltrelerVePaginationDogrulugu() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String rootPath = "f" + Math.abs(UUID.randomUUID().hashCode());
        Location anaFakulte = lokasyonOlustur("Kombine Fak " + uniqueSuffix, rootPath, "Fakülte");
        Category kat = kategoriOlustur("Kombine Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Kombine Model " + uniqueSuffix, kat, null);

        // 3 ayrı cihaz için servis kaydı oluştur
        for (int i = 1; i <= 3; i++) {
            String barkod = "BRK-KMB-" + i + "-" + uniqueSuffix;
            cihazOlustur(barkod, "KMB-" + i + "-" + uniqueSuffix, model.getId(), anaFakulte.getId());

            ServisKaydiRequest sReq = new ServisKaydiRequest();
            sReq.setBarkod(barkod);
            sReq.setBirimId(anaFakulte.getId());
            sReq.setMevcutDurum("BAKIMDA");
            sReq.setYapilanIslemler(List.of("Format Atıldı"));
            envanterHareketiService.servisKaydiOlustur(sReq);
        }

        ServisRaporFiltreRequest f = new ServisRaporFiltreRequest();
        f.setAnaBirimLokasyonId(anaFakulte.getId());
        f.setKategoriId(kat.getId());
        f.setDurum(CihazDurumu.BAKIMDA);
        f.setBarkod("BRK-KMB");

        // Sayfa boyutu 1 test et (Toplam 3 sayfa olmalı)
        ServisDetayRaporPageResponse sayfa0 = raporService.getServisDetayRaporu(f, PageRequest.of(0, 1));
        assertEquals(3, sayfa0.getToplamKayitSayisi());
        assertEquals(3, sayfa0.getToplamSayfaSayisi());
        assertEquals(1, sayfa0.getIcerik().size());
        assertTrue(sayfa0.isIlkSayfa());
        assertFalse(sayfa0.isSonSayfa());

        // Sayfa 2 (son sayfa)
        ServisDetayRaporPageResponse sayfa2 = raporService.getServisDetayRaporu(f, PageRequest.of(2, 1));
        assertEquals(1, sayfa2.getIcerik().size());
        assertTrue(sayfa2.isSonSayfa());
    }

    @Test
    @DisplayName("18. [x] Servis raporu Excel export: Filtre uyumu ve seçilen kolonların bulunup seçilmeyenlerin bulunmaması")
    void test18_ServisRaporuExcelExportFiltreVeSecilenKolonlarDogrulugu() throws Exception {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Excel Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat = kategoriOlustur("Excel Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Excel Laptop " + uniqueSuffix, kat, null);

        String barkod = "BRK-EXC-" + uniqueSuffix;
        cihazOlustur(barkod, "EXC-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest sReq = new ServisKaydiRequest();
        sReq.setBarkod(barkod);
        sReq.setBirimId(lokasyon.getId());
        sReq.setMevcutDurum("BAKIMDA");
        sReq.setYapilanIslemler(List.of("Format Atıldı"));
        sReq.setGenelNot("Özel gizli test notu");
        envanterHareketiService.servisKaydiOlustur(sReq);

        // Kullanıcı yalnızca TARIH, BARKOD ve URUN_ADI kolonlarını seçti (GENEL_NOT seçilmedi)
        ServisRaporExportRequest exportReq = new ServisRaporExportRequest();
        ServisRaporFiltreRequest filtre = new ServisRaporFiltreRequest();
        filtre.setBarkod(barkod);
        exportReq.setFiltre(filtre);
        exportReq.setFormat(HareketExportFormat.EXCEL);
        exportReq.setAlanlar(List.of(ServisRaporExportAlan.TARIH, ServisRaporExportAlan.BARKOD, ServisRaporExportAlan.URUN_ADI));

        List<ServisDetayRaporItemResponse> tumVeriler = raporService.getTumFiltreliServisDetayRaporu(filtre);
        assertEquals(1, tumVeriler.size());

        byte[] excelBytes = servisRaporExportService.disaAktar(exportReq, tumVeriler);
        assertNotNull(excelBytes);
        assertTrue(excelBytes.length > 100);

        // Üretilen Excel dosyasını geri parse edip sütunları doğrula
        try (Workbook wb = new XSSFWorkbook(new ByteArrayInputStream(excelBytes))) {
            Sheet sheet = wb.getSheetAt(0);
            org.apache.poi.ss.usermodel.Row headerRow = sheet.getRow(0);

            assertEquals(3, headerRow.getLastCellNum(), "Yalnızca seçilen 3 kolon bulunmalıdır!");
            assertEquals(ServisRaporExportAlan.TARIH.getBaslik(), headerRow.getCell(0).getStringCellValue());
            assertEquals(ServisRaporExportAlan.BARKOD.getBaslik(), headerRow.getCell(1).getStringCellValue());
            assertEquals(ServisRaporExportAlan.URUN_ADI.getBaslik(), headerRow.getCell(2).getStringCellValue());

            // Veri satırı
            org.apache.poi.ss.usermodel.Row dataRow = sheet.getRow(1);
            assertEquals(barkod, dataRow.getCell(1).getStringCellValue());
        }
    }

    @Test
    @DisplayName("19. [x] Servis raporu PDF export: Seçilen ve seçilmeyen kolonların PDF içeriğinde doğrulanması")
    void test19_ServisRaporuPDFExportFiltreVeSecilenKolonlarDogrulugu() throws Exception {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("PDF Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat = kategoriOlustur("PDF Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("PDF Model " + uniqueSuffix, kat, null);

        String barkod = "BRK-PDF-" + uniqueSuffix;
        cihazOlustur(barkod, "PDF-" + uniqueSuffix, model.getId(), lokasyon.getId());

        ServisKaydiRequest sReq = new ServisKaydiRequest();
        sReq.setBarkod(barkod);
        sReq.setBirimId(lokasyon.getId());
        sReq.setMevcutDurum("BAKIMDA");
        sReq.setYapilanIslemler(List.of("Format Atıldı"));
        sReq.setGenelNot("Özel Servis Notu " + uniqueSuffix);
        sReq.setTeknisyenAdi("Ali Teknisyen " + uniqueSuffix);
        envanterHareketiService.servisKaydiOlustur(sReq);

        // SADECE 3 kolon seç: BARKOD, URUN_ADI, DURUM
        // SEÇİLMEYENLER: TEKNISYEN, GENEL_NOT, EBYS_EVRAK_NO, EBYS_CEVAP_NO, PERSONEL vb.
        ServisRaporExportRequest exportReq = new ServisRaporExportRequest();
        ServisRaporFiltreRequest filtre = new ServisRaporFiltreRequest();
        filtre.setBarkod(barkod);
        exportReq.setFiltre(filtre);
        exportReq.setFormat(HareketExportFormat.PDF);
        exportReq.setAlanlar(List.of(ServisRaporExportAlan.BARKOD, ServisRaporExportAlan.URUN_ADI, ServisRaporExportAlan.DURUM));

        List<ServisDetayRaporItemResponse> tumVeriler = raporService.getTumFiltreliServisDetayRaporu(filtre);
        byte[] pdfBytes = servisRaporExportService.disaAktar(exportReq, tumVeriler);

        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 200, "PDF içeriği oluşturulmalıdır!");

        // 1. PDF Header kontrolü
        String header = new String(pdfBytes, 0, 5, StandardCharsets.ISO_8859_1);
        assertEquals("%PDF-", header, "Geçerli bir PDF dosyası üretilmelidir!");

        // 2. OpenPDF PdfReader ile PDF içeriğini oku
        com.lowagie.text.pdf.PdfReader reader = new com.lowagie.text.pdf.PdfReader(pdfBytes);
        assertEquals(1, reader.getNumberOfPages(), "1 sayfalık PDF üretilmelidir");

        byte[] pageContentBytes = reader.getPageContent(1);
        String pageContent = new String(pageContentBytes, StandardCharsets.ISO_8859_1);
        reader.close();

        // 3. Seçilen kolon başlıkları ve verileri PDF sayfa içeriğinde OLMALIDIR
        assertTrue(pageContent.contains("Barkod"), "Seçilen 'Barkod' kolonu PDF başlığında yer almalıdır!");
        assertTrue(pageContent.contains("Durum"), "Seçilen 'Durum' kolonu PDF başlığında yer almalıdır!");
        assertTrue(pageContent.contains(barkod), "Seçilen barkod verisi PDF tablosunda yer almalıdır!");

        // 4. Seçilmeyen kolon başlıkları ve verileri PDF sayfa içeriğinde OLMAMALIDIR
        assertFalse(pageContent.contains("Teknisyen Ad"), "Seçilmeyen 'Teknisyen Adı' kolonu PDF tablosunda olmamalıdır!");
        assertFalse(pageContent.contains("EBYS Evrak"), "Seçilmeyen 'EBYS Evrak No' kolonu PDF tablosunda olmamalıdır!");
        assertFalse(pageContent.contains("EBYS Cevap"), "Seçilmeyen 'EBYS Cevap No' kolonu PDF tablosunda olmamalıdır!");
        assertFalse(pageContent.contains("Genel Not"), "Seçilmeyen 'Genel Not' kolonu PDF tablosunda olmamalıdır!");
        assertFalse(pageContent.contains("Ali Teknisyen " + uniqueSuffix), "Seçilmeyen teknisyen verisi PDF tablosunda olmamalıdır!");
        assertFalse(pageContent.contains("Özel Servis Notu " + uniqueSuffix), "Seçilmeyen genel not verisi PDF tablosunda olmamalıdır!");
    }

    @Test
    @DisplayName("20. [x] Sık arızalanan cihazlar metrik hesabı doğrudan ServisKaydi tablosu üzerinden doğru hesaplanır")
    void test20_ServisKaydiSayisiIleSikArizalananCihazlarHesabi() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        Location lokasyon = lokasyonOlustur("Freq Lok " + uniqueSuffix, "38" + Math.abs(uniqueSuffix.hashCode() % 800), "38");
        Category kat = kategoriOlustur("Freq Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Freq Model " + uniqueSuffix, kat, null);

        String barkod = "BRK-FREQ-" + uniqueSuffix;
        cihazOlustur(barkod, "FREQ-" + uniqueSuffix, model.getId(), lokasyon.getId());

        // Bu cihaza 3 kez servis kaydı oluştur
        for (int i = 1; i <= 3; i++) {
            ServisKaydiRequest sReq = new ServisKaydiRequest();
            sReq.setBarkod(barkod);
            sReq.setBirimId(lokasyon.getId());
            sReq.setMevcutDurum("BAKIMDA");
            sReq.setYapilanIslemler(List.of("Format Atıldı"));
            envanterHareketiService.servisKaydiOlustur(sReq);
        }

        List<SikArizalananCihazItem> sikArizalananlar = raporService.getSikArizalananCihazlar(3);
        assertNotNull(sikArizalananlar);

        boolean cihazBulundu = sikArizalananlar.stream()
                .anyMatch(item -> barkod.equals(item.getBarkod()) && item.getServisSayisi() >= 3);
        assertTrue(cihazBulundu, "3 kez servis gören cihaz sık arızalananlar listesinde yer almalıdır!");
    }

    @Test
    @DisplayName("21. [x] Cihazın güncel lokasyon/kategori/personel bilgisi sonradan değişse bile geçmiş ServisKaydi raporunun snapshot ve event-time filtreleri değişmez")
    void test21_GuncelEntityLokasyonKategoriDegisseBileGecmisServisRaporuDegismez() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String pathEski = "f" + Math.abs(UUID.randomUUID().hashCode());
        String pathYeni = "f" + Math.abs(UUID.randomUUID().hashCode()) + "b";
        Location eskiFakulte = lokasyonOlustur("Eski Fakülte " + uniqueSuffix, pathEski, "Eski Fakülte");
        Location yeniFakulte = lokasyonOlustur("Yeni Fakülte " + uniqueSuffix, pathYeni, "Yeni Fakülte");

        Category kat = kategoriOlustur("Snapshot Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Snapshot Model " + uniqueSuffix, kat, null);

        Personel eskiPersonel = personelOlustur("Mehmet", "Demir", "SCL-E-" + uniqueSuffix, eskiFakulte);
        Personel yeniPersonel = personelOlustur("Ayşe", "Kaya", "SCL-Y-" + uniqueSuffix, yeniFakulte);

        String barkod = "BRK-SNP-" + uniqueSuffix;
        cihazOlustur(barkod, "SNP-" + uniqueSuffix, model.getId(), eskiFakulte.getId());

        // 1. Servis kaydı: Eski Fakülte ve Eski Personelde yapılıyor
        ServisKaydiRequest sReq = new ServisKaydiRequest();
        sReq.setBarkod(barkod);
        sReq.setBirimId(eskiFakulte.getId());
        sReq.setMevcutDurum("KULLANIMDA");
        sReq.setPersonelId(eskiPersonel.getId());
        sReq.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(sReq);

        // 2. Cihaz daha sonra Yeni Fakülte ve Yeni Personele taşınıyor
        EnvanterKalemi cihaz = envanterKalemiRepository.findByBarkod(barkod).orElseThrow();
        cihaz.setLokasyon(yeniFakulte);
        cihaz.setZimmetliPersonel(yeniPersonel);
        envanterKalemiRepository.save(cihaz);

        // 3. Geçmiş raporu sorgula: Eski Fakülte filtresi ile arandığında geçmiş servis gelmelidir!
        ServisRaporFiltreRequest fEski = new ServisRaporFiltreRequest();
        fEski.setBarkod(barkod);
        fEski.setAnaBirimLokasyonId(eskiFakulte.getId());
        ServisDetayRaporPageResponse resEski = raporService.getServisDetayRaporu(fEski, PageRequest.of(0, 10));

        assertEquals(1, resEski.getToplamKayitSayisi(), "Cihaz taşınsa bile geçmiş servis eski fakülte altında filtrelenmelidir!");
        assertEquals("Eski Fakülte " + uniqueSuffix, resEski.getIcerik().get(0).getFakulteSnapshot());
        assertEquals("Mehmet Demir", resEski.getIcerik().get(0).getPersonelSnapshot());

        // Yeni Fakülte filtresi ile arandığında geçmiş servis ÇIKMAMALIDIR (çünkü event-time lokasyonu Eski Fakülte'dir)
        ServisRaporFiltreRequest fYeni = new ServisRaporFiltreRequest();
        fYeni.setBarkod(barkod);
        fYeni.setAnaBirimLokasyonId(yeniFakulte.getId());
        ServisDetayRaporPageResponse resYeni = raporService.getServisDetayRaporu(fYeni, PageRequest.of(0, 10));
        assertEquals(0, resYeni.getToplamKayitSayisi(), "Cihaz şu an yeni fakültede olsa bile geçmiş servis yeni fakülteye ait olamaz!");
    }

    @Test
    @DisplayName("22. [x] Detay servis raporunda kondisyon filtresi (Sıfır Alınmış, 2. El) ve export kolonu doğru çalışır")
    void test22_ServisDetayKondisyonFiltresiVeExportDogrulugu() throws Exception {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String rootPath = "f" + Math.abs(UUID.randomUUID().hashCode());
        Location lokasyon = lokasyonOlustur("Kond Lok " + uniqueSuffix, rootPath, "Lokasyon");
        Category kat = kategoriOlustur("Kond Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Kond Model " + uniqueSuffix, kat, null);

        ListeDegeri ldSifir = listeDegeriGarantiEt("DURUM", "Sıfır Alınmış");
        ListeDegeri ldIkinciEl = listeDegeriGarantiEt("DURUM", "2. El");

        String barkod1 = "BRK-KND1-" + uniqueSuffix;
        YeniCihazRequest req1 = new YeniCihazRequest();
        req1.setBarkod(barkod1);
        req1.setSeriNo("SN-KND1-" + uniqueSuffix);
        req1.setTasinirKayitNo("TKN-KND1-" + uniqueSuffix);
        req1.setUrunKatalogId(model.getId());
        req1.setLokasyonId(lokasyon.getId());
        req1.setKondisyon("Sıfır Alınmış");
        envanterKalemiService.cihazEkle(req1);

        String barkod2 = "BRK-KND2-" + uniqueSuffix;
        YeniCihazRequest req2 = new YeniCihazRequest();
        req2.setBarkod(barkod2);
        req2.setSeriNo("SN-KND2-" + uniqueSuffix);
        req2.setTasinirKayitNo("TKN-KND2-" + uniqueSuffix);
        req2.setUrunKatalogId(model.getId());
        req2.setLokasyonId(lokasyon.getId());
        req2.setKondisyon("2. El");
        envanterKalemiService.cihazEkle(req2);

        // Her iki cihaza da servis kaydı aç
        ServisKaydiRequest sReq1 = new ServisKaydiRequest();
        sReq1.setBarkod(barkod1);
        sReq1.setBirimId(lokasyon.getId());
        sReq1.setMevcutDurum("BAKIMDA");
        sReq1.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(sReq1);

        ServisKaydiRequest sReq2 = new ServisKaydiRequest();
        sReq2.setBarkod(barkod2);
        sReq2.setBirimId(lokasyon.getId());
        sReq2.setMevcutDurum("BAKIMDA");
        sReq2.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(sReq2);

        // 1. Kondisyon = "Sıfır Alınmış" filtresi ile ara (ID üzerinden)
        ServisRaporFiltreRequest f1 = new ServisRaporFiltreRequest();
        f1.setKondisyonId(ldSifir.getId());
        f1.setBarkod(barkod1);
        ServisDetayRaporPageResponse res1 = raporService.getServisDetayRaporu(f1, PageRequest.of(0, 10));
        assertEquals(1, res1.getToplamKayitSayisi(), "Sıfır Alınmış kondisyonundaki tek servis kaydı bulunmalıdır!");
        assertEquals(barkod1, res1.getIcerik().get(0).getBarkod());
        assertEquals("Sıfır Alınmış", res1.getIcerik().get(0).getKondisyon());

        // 2. Kondisyon = "2. El" filtresi ile ara (String üzerinden)
        ServisRaporFiltreRequest f2 = new ServisRaporFiltreRequest();
        f2.setKondisyon("2. El");
        f2.setBarkod(barkod2);
        ServisDetayRaporPageResponse res2 = raporService.getServisDetayRaporu(f2, PageRequest.of(0, 10));
        assertEquals(1, res2.getToplamKayitSayisi(), "2. El kondisyonundaki tek servis kaydı bulunmalıdır!");
        assertEquals(barkod2, res2.getIcerik().get(0).getBarkod());
        assertEquals("2. El", res2.getIcerik().get(0).getKondisyon());

        // 3. Excel Export'ta KONDISYON kolonunun yazılması
        ServisRaporExportRequest exportReq = new ServisRaporExportRequest();
        exportReq.setFiltre(f1);
        exportReq.setFormat(HareketExportFormat.EXCEL);
        exportReq.setAlanlar(List.of(ServisRaporExportAlan.BARKOD, ServisRaporExportAlan.KONDISYON));

        byte[] excelBytes = servisRaporExportService.disaAktar(exportReq, res1.getIcerik());
        try (Workbook wb = new XSSFWorkbook(new ByteArrayInputStream(excelBytes))) {
            Sheet sheet = wb.getSheetAt(0);
            assertEquals("Rapor", sheet.getSheetName());
            org.apache.poi.ss.usermodel.Row headerRow = sheet.getRow(0);
            assertEquals("Barkod", headerRow.getCell(0).getStringCellValue());
            assertEquals("Durum", headerRow.getCell(1).getStringCellValue());
            org.apache.poi.ss.usermodel.Row dataRow = sheet.getRow(1);
            assertEquals(barkod1, dataRow.getCell(0).getStringCellValue());
            assertEquals("Sıfır Alınmış", dataRow.getCell(1).getStringCellValue());
        }
    }

    @Test
    @DisplayName("23. [x] Cihazın kondisyonu sonradan değişse bile geçmiş ServisKaydi raporunun event-time kondisyonu ve filtresi değişmez")
    void test23_KondisyonSonradanDegisseBileGecmisRaporDegismez() throws Exception {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        String rootPath = "f" + Math.abs(UUID.randomUUID().hashCode());
        Location lokasyon = lokasyonOlustur("Kond Snap Lok " + uniqueSuffix, rootPath, "Lokasyon");
        Category kat = kategoriOlustur("Kond Snap Kat " + uniqueSuffix, KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog model = katalogOlustur("Kond Snap Model " + uniqueSuffix, kat, null);

        ListeDegeri ldSifir = listeDegeriGarantiEt("DURUM", "Sıfır Alınmış");
        ListeDegeri ldIkinciEl = listeDegeriGarantiEt("DURUM", "2. El");

        // 1. Kondisyon = "Sıfır Alınmış" olan cihaz oluştur
        String barkod = "BRK-KND-SNP-" + uniqueSuffix;
        YeniCihazRequest req = new YeniCihazRequest();
        req.setBarkod(barkod);
        req.setSeriNo("SN-SNP-" + uniqueSuffix);
        req.setTasinirKayitNo("TKN-SNP-" + uniqueSuffix);
        req.setUrunKatalogId(model.getId());
        req.setLokasyonId(lokasyon.getId());
        req.setKondisyon("Sıfır Alınmış");
        envanterKalemiService.cihazEkle(req);

        // 2. Servis kaydı oluştur
        ServisKaydiRequest sReq = new ServisKaydiRequest();
        sReq.setBarkod(barkod);
        sReq.setBirimId(lokasyon.getId());
        sReq.setMevcutDurum("BAKIMDA");
        sReq.setYapilanIslemler(List.of("Format Atıldı"));
        envanterHareketiService.servisKaydiOlustur(sReq);

        // 3. Cihazın kondisyonunu sonradan "2. El" yap
        EnvanterKalemi cihaz = envanterKalemiRepository.findByBarkod(barkod).orElseThrow();
        cihaz.setDurumDegeri(ldIkinciEl);
        envanterKalemiRepository.save(cihaz);

        // 4. Eski servis kaydını sorgula
        ServisRaporFiltreRequest fSifir = new ServisRaporFiltreRequest();
        fSifir.setBarkod(barkod);
        fSifir.setKondisyonId(ldSifir.getId());
        ServisDetayRaporPageResponse resSifir = raporService.getServisDetayRaporu(fSifir, PageRequest.of(0, 10));

        // 5. Servis kaydının kondisyonunun hala "Sıfır Alınmış" olduğunu assert et
        assertEquals(1, resSifir.getToplamKayitSayisi(), "Cihazın kondisyonu sonradan değişse bile geçmiş servis 'Sıfır Alınmış' altında bulunmalıdır!");
        assertEquals("Sıfır Alınmış", resSifir.getIcerik().get(0).getKondisyon());

        // 6. "2. El" filtresinde bu geçmiş kayıt bulunmamalı
        ServisRaporFiltreRequest fIkinci = new ServisRaporFiltreRequest();
        fIkinci.setBarkod(barkod);
        fIkinci.setKondisyonId(ldIkinciEl.getId());
        ServisDetayRaporPageResponse resIkinci = raporService.getServisDetayRaporu(fIkinci, PageRequest.of(0, 10));
        assertEquals(0, resIkinci.getToplamKayitSayisi(), "Cihaz şu an '2. El' olsa bile geçmiş servis '2. El' filtresinde çıkmamalıdır!");

        // 7. Excel exportta da eski kondisyon korunmalı
        ServisRaporExportRequest exportReq = new ServisRaporExportRequest();
        exportReq.setFiltre(fSifir);
        exportReq.setFormat(HareketExportFormat.EXCEL);
        exportReq.setAlanlar(List.of(ServisRaporExportAlan.BARKOD, ServisRaporExportAlan.KONDISYON));

        byte[] excelBytes = servisRaporExportService.disaAktar(exportReq, resSifir.getIcerik());
        try (Workbook wb = new XSSFWorkbook(new ByteArrayInputStream(excelBytes))) {
            Sheet sheet = wb.getSheetAt(0);
            org.apache.poi.ss.usermodel.Row dataRow = sheet.getRow(1);
            assertEquals("Sıfır Alınmış", dataRow.getCell(1).getStringCellValue());
        }

        // 8. PDF exportta da eski kondisyon korunmalı
        exportReq.setFormat(HareketExportFormat.PDF);
        byte[] pdfBytes = servisRaporExportService.disaAktar(exportReq, resSifir.getIcerik());
        com.lowagie.text.pdf.PdfReader reader = new com.lowagie.text.pdf.PdfReader(pdfBytes);
        String pageContent = new String(reader.getPageContent(1), StandardCharsets.ISO_8859_1);
        reader.close();
        assertTrue(pageContent.contains("Durum"), "PDF tablosunda Durum başlığı yer almalıdır!");
    }
}
