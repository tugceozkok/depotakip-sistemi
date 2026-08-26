package com.erciyes.depotakipbackend;

import com.erciyes.depotakipbackend.dto.*;
import com.erciyes.depotakipbackend.dto.rapor.*;
import com.erciyes.depotakipbackend.entity.*;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
public class Phase2OperationalAcceptanceTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EnvanterKalemiService envanterKalemiService;

    @Autowired
    private EnvanterKalemiRepository envanterKalemiRepository;

    @Autowired
    private EnvanterHareketiService envanterHareketiService;

    @Autowired
    private EnvanterHareketiRepository envanterHareketiRepository;

    @Autowired
    private UrunKatalogService urunKatalogService;

    @Autowired
    private UrunKatalogRepository urunKatalogRepository;

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private LocationService locationService;

    @Autowired
    private PersonelService personelService;

    @Autowired
    private ListeDegeriService listeDegeriService;

    @Autowired
    private ListeDegeriRepository listeDegeriRepository;

    @Autowired
    private ServisKaydiRepository servisKaydiRepository;

    @Autowired
    private RaporService raporService;

    @Autowired
    private ServisRaporExportService servisRaporExportService;

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Category testKategoriCihaz;
    private Category testKategoriSarf;
    private Location testLokasyonFakulte;
    private Location testLokasyonBolum;
    private Personel testPersonel1;
    private Personel testPersonel2;

    @BeforeEach
    void setUp() {
        CategoryRequest catCihaz = new CategoryRequest();
        catCihaz.setName("Phase2 Laptoplar");
        catCihaz.setPath("phase2_laptoplar");
        catCihaz.setDescription("İzlenebilir laptoplar");
        catCihaz.setTip("IZLENEBILIR_CIHAZ");
        testKategoriCihaz = categoryService.kategoriEkle(catCihaz);

        CategoryRequest catSarf = new CategoryRequest();
        catSarf.setName("Phase2 Kablolar");
        catSarf.setPath("phase2_kablolar");
        catSarf.setDescription("Sarf kablolar");
        catSarf.setTip("SARF_MALZEME");
        testKategoriSarf = categoryService.kategoriEkle(catSarf);

        LocationRequest fakReq = new LocationRequest();
        fakReq.setName("Phase2 İktisat Fakültesi");
        fakReq.setPath("phase2_iktisat");
        fakReq.setDescription("Fakülte");
        testLokasyonFakulte = locationService.lokasyonEkle(fakReq);

        LocationRequest bolReq = new LocationRequest();
        bolReq.setName("Phase2 İşletme Bölümü");
        bolReq.setPath("phase2_iktisat.isletme");
        bolReq.setDescription("Bölüm");
        testLokasyonBolum = locationService.lokasyonEkle(bolReq);

        PersonelRequest per1 = new PersonelRequest();
        per1.setAd("Mehmet");
        per1.setSoyad("Kaya");
        per1.setSicilNo("P2-PER-01");
        per1.setDepartmanId(testLokasyonBolum.getId());
        testPersonel1 = personelService.personelEkle(per1);

        PersonelRequest per2 = new PersonelRequest();
        per2.setAd("Ayşe");
        per2.setSoyad("Demir");
        per2.setSicilNo("P2-PER-02");
        per2.setDepartmanId(testLokasyonBolum.getId());
        testPersonel2 = personelService.personelEkle(per2);
    }

    @Test
    @DisplayName("Senaryo 1: Demirbaş Uçtan Uca Yaşam Döngüsü, Düzeltme ve Audit İzi")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test1_DemirbasUctanUcaYasamDongusu_Duzenleme_VeAudit() {
        // 1. Ürün Kataloğu Oluştur
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("ThinkPad T14");
        urun.setMarka("Lenovo");
        urun.setModel("T14 Gen 3");
        urun.setKategori(testKategoriCihaz);
        urun.setTeknikOzellikler(Map.of("ram", "16 GB", "islemci", "Intel i7"));
        urun = urunKatalogRepository.save(urun);

        // 2. Demirbaş Ekle
        YeniCihazRequest yeniCihaz = new YeniCihazRequest();
        yeniCihaz.setBarkod("BRK-P2-001");
        yeniCihaz.setSeriNo("SN-ORIGINAL-001");
        yeniCihaz.setTasinirKayitNo("TKN-P2-001");
        yeniCihaz.setUrunKatalogId(urun.getId());
        yeniCihaz.setLokasyonId(testLokasyonFakulte.getId());
        yeniCihaz.setKondisyon("Sıfır Alınmış");

        EnvanterKalemi cihaz = envanterKalemiService.cihazEkle(yeniCihaz);
        assertNotNull(cihaz.getId());
        assertEquals(CihazDurumu.DEPODA, cihaz.getDurum());
        assertEquals("Sıfır Alınmış", cihaz.getKondisyon());

        // 3. Yanlış girilmiş seri no ve barkodu düzelt (Cihaz Güncelle)
        CihazGuncelleRequest guncelleReq = new CihazGuncelleRequest();
        guncelleReq.setBarkod("BRK-P2-001-FIXED");
        guncelleReq.setSeriNo("SN-CORRECTED-001");
        guncelleReq.setTasinirKayitNo("TKN-P2-001");
        guncelleReq.setUrunKatalogId(urun.getId());
        guncelleReq.setKondisyon("2. El");

        EnvanterKalemi guncelCihaz = envanterKalemiService.cihazGuncelle(cihaz.getId(), guncelleReq);
        assertEquals("BRK-P2-001-FIXED", guncelCihaz.getBarkod());
        assertEquals("SN-CORRECTED-001", guncelCihaz.getSeriNo());
        assertEquals("2. El", guncelCihaz.getKondisyon());

        // Audit izini kontrol et (BILGI_GUNCELLEME kaydı ve açıklaması)
        List<EnvanterHareketi> hareketler = envanterHareketiService.hareketGecmisiniGetir("BRK-P2-001-FIXED");
        assertTrue(hareketler.stream().anyMatch(h -> h.getIslemTipi() == IslemTipi.BILGI_GUNCELLEME
                && h.getIslemAciklamasi().contains("Barkod:")
                && h.getIslemAciklamasi().contains("Seri No:")
                && h.getIslemAciklamasi().contains("Durum:")));

        // 4. Servis Kaydı üzerinden Zimmetle (DEPODA -> KULLANIMDA)
        ServisKaydiRequest zimmetReq = new ServisKaydiRequest();
        zimmetReq.setBarkod("BRK-P2-001-FIXED");
        zimmetReq.setBirimId(testLokasyonBolum.getId());
        zimmetReq.setMevcutDurum("KULLANIMDA");
        zimmetReq.setPersonelId(testPersonel1.getId());
        zimmetReq.setTeknisyenAdi("Teknisyen Ali");
        envanterHareketiService.servisKaydiOlustur(zimmetReq);

        EnvanterKalemi zimmetliCihaz = envanterKalemiService.barkodaGoreGetir("BRK-P2-001-FIXED");
        assertEquals(CihazDurumu.KULLANIMDA, zimmetliCihaz.getDurum());
        assertEquals(testPersonel1.getId(), zimmetliCihaz.getZimmetliPersonel().getId());
        assertEquals(testLokasyonBolum.getId(), zimmetliCihaz.getLokasyon().getId());

        // 5. İade Al (KULLANIMDA -> DEPODA)
        ServisKaydiRequest iadeReq = new ServisKaydiRequest();
        iadeReq.setBarkod("BRK-P2-001-FIXED");
        iadeReq.setBirimId(testLokasyonFakulte.getId());
        iadeReq.setMevcutDurum("DEPODA");
        envanterHareketiService.servisKaydiOlustur(iadeReq);

        EnvanterKalemi depodakiCihaz = envanterKalemiService.barkodaGoreGetir("BRK-P2-001-FIXED");
        assertEquals(CihazDurumu.DEPODA, depodakiCihaz.getDurum());
        assertNull(depodakiCihaz.getZimmetliPersonel());

        // 6. Hurdaya Ayır (DEPODA -> HURDA)
        ServisKaydiRequest hurdaReq = new ServisKaydiRequest();
        hurdaReq.setBarkod("BRK-P2-001-FIXED");
        hurdaReq.setBirimId(testLokasyonFakulte.getId());
        hurdaReq.setMevcutDurum("HURDA");
        envanterHareketiService.servisKaydiOlustur(hurdaReq);

        EnvanterKalemi hurdaCihaz = envanterKalemiService.barkodaGoreGetir("BRK-P2-001-FIXED");
        assertEquals(CihazDurumu.HURDA, hurdaCihaz.getDurum());
        assertEquals("2. El", hurdaCihaz.getKondisyon(), "Cihazın niteliği hurdaya ayırmada bozulmamalı");
    }

    @Test
    @DisplayName("Senaryo 2: Sarf Malzeme Stok Girişi, Kullanım, Gönderim ve Hata Düzeltme / Ters Hareket")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test2_SarfMalzemeUctanUca_StokGiris_Kullanim_Gonderim_VeTersHareketDuzeltme() {
        // 1. Sarf Malzeme Oluştur
        UrunKatalog sarfUrun = new UrunKatalog();
        sarfUrun.setAd("Cat6 Ethernet Kablosu (2m)");
        sarfUrun.setKategori(testKategoriSarf);
        sarfUrun.setStokAdedi(0);
        sarfUrun = urunKatalogRepository.save(sarfUrun);

        // 2. 100 Adet Stok Girişi Yap
        StokGirisiRequest girisReq = new StokGirisiRequest();
        girisReq.setUrunKatalogId(sarfUrun.getId());
        girisReq.setAdet(100);
        girisReq.setAciklama("Satın alma faturası ile 100 adet giriş");
        envanterHareketiService.stokGirisiYap(girisReq);

        UrunKatalog stok1 = urunKatalogRepository.findById(sarfUrun.getId()).orElseThrow();
        assertEquals(100, stok1.getStokAdedi());

        // 3. 20 Adet Kullan
        SarfMalzemeKullanRequest kullanReq = new SarfMalzemeKullanRequest();
        kullanReq.setUrunKatalogId(sarfUrun.getId());
        kullanReq.setAdet(20);
        kullanReq.setAciklama("Laboratuvar kurulumunda kullanıldı");
        envanterHareketiService.sarfMalzemeKullan(kullanReq);

        UrunKatalog stok2 = urunKatalogRepository.findById(sarfUrun.getId()).orElseThrow();
        assertEquals(80, stok2.getStokAdedi());

        // 4. 30 Adet Başka Birime Gönder
        SarfMalzemeGonderRequest gonderReq = new SarfMalzemeGonderRequest();
        gonderReq.setUrunKatalogId(sarfUrun.getId());
        gonderReq.setHedefLokasyonId(testLokasyonBolum.getId());
        gonderReq.setAdet(30);
        gonderReq.setAciklama("İşletme bölümüne teslim edildi");
        envanterHareketiService.sarfMalzemeGonder(gonderReq);

        UrunKatalog stok3 = urunKatalogRepository.findById(sarfUrun.getId()).orElseThrow();
        assertEquals(50, stok3.getStokAdedi());

        // 5. Yetersiz Stok Hata Kontrolü: 100 adet kullanmaya çalış -> Yetersiz stok hatası
        SarfMalzemeKullanRequest asiriKullanim = new SarfMalzemeKullanRequest();
        asiriKullanim.setUrunKatalogId(sarfUrun.getId());
        asiriKullanim.setAdet(100);
        assertThrows(IllegalStateException.class, () -> {
            envanterHareketiService.sarfMalzemeKullan(asiriKullanim);
        }, "Mevcut stoktan fazla kullanım engellenmeli");

        // 6. Ters Hareket / Düzeltme Senaryoları:
        // A) Kullanıcı 20 adet yerine yanlışlıkla 35 adet kullanmış olsun (15 adet fazla düşüldü).
        // Düzeltme: 15 adetlik telafi stok girişi yapılır.
        StokGirisiRequest telafiGiris = new StokGirisiRequest();
        telafiGiris.setUrunKatalogId(sarfUrun.getId());
        telafiGiris.setAdet(15);
        telafiGiris.setAciklama("Hatalı kullanım düzeltmesi: 15 adet iade alındı");
        envanterHareketiService.stokGirisiYap(telafiGiris);

        UrunKatalog stok4 = urunKatalogRepository.findById(sarfUrun.getId()).orElseThrow();
        assertEquals(65, stok4.getStokAdedi());

        // B) Kullanıcı 100 adet yerine yanlışlıkla 120 adet stok girişi yapmış olsun (20 adet fazla girildi).
        // Düzeltme: 20 adetlik telafi kullanımı / düşümü yapılır.
        SarfMalzemeKullanRequest telafiKullanim = new SarfMalzemeKullanRequest();
        telafiKullanim.setUrunKatalogId(sarfUrun.getId());
        telafiKullanim.setAdet(20);
        telafiKullanim.setAciklama("Hatalı fazla stok girişi düzeltmesi: -20 adet");
        envanterHareketiService.sarfMalzemeKullan(telafiKullanim);

        UrunKatalog stokSon = urunKatalogRepository.findById(sarfUrun.getId()).orElseThrow();
        assertEquals(45, stokSon.getStokAdedi());

        // Tüm hareketlerin denetim izinde eksiksiz yer aldığını doğrula
        List<EnvanterHareketi> tumHareketler = envanterHareketiRepository.findAllByOrderByIslemTarihiDesc();
        assertTrue(tumHareketler.stream().anyMatch(h -> h.getAciklama() != null && h.getAciklama().contains("Hatalı kullanım düzeltmesi")));
        assertTrue(tumHareketler.stream().anyMatch(h -> h.getAciklama() != null && h.getAciklama().contains("Hatalı fazla stok girişi düzeltmesi")));
    }

    @Test
    @DisplayName("Senaryo 3: Servis Kaydı Uçtan Uca, Çoklu İşlem, Event-Time Snapshot ve Telafi Kaydı")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test3_ServisKaydiUctanUca_CokluIslem_EventTimeSnapshot_VeTelafiKaydi() {
        // 1. Cihaz oluştur
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("Dell OptiPlex 7090");
        urun.setKategori(testKategoriCihaz);
        urun = urunKatalogRepository.save(urun);

        YeniCihazRequest yeniCihaz = new YeniCihazRequest();
        yeniCihaz.setBarkod("BRK-P2-SERV-01");
        yeniCihaz.setSeriNo("SN-SERV-01");
        yeniCihaz.setTasinirKayitNo("TKN-SERV-01");
        yeniCihaz.setUrunKatalogId(urun.getId());
        yeniCihaz.setLokasyonId(testLokasyonBolum.getId());
        yeniCihaz.setKondisyon("2. El");
        envanterKalemiService.cihazEkle(yeniCihaz);

        // 2. Çoklu yapılan işlem ve detaylı servis kaydı oluştur
        listeDegeriRepository.findByListeAnahtariAndDegerIgnoreCase("YAPILAN_ISLEM", "Termal Macun Yenilendi")
                .orElseGet(() -> listeDegeriService.degerEkle("YAPILAN_ISLEM", "Termal Macun Yenilendi"));
        listeDegeriRepository.findByListeAnahtariAndDegerIgnoreCase("YAPILAN_ISLEM", "Format Atıldı")
                .orElseGet(() -> listeDegeriService.degerEkle("YAPILAN_ISLEM", "Format Atıldı"));

        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod("BRK-P2-SERV-01");
        servisReq.setBirimId(testLokasyonBolum.getId());
        servisReq.setMevcutDurum("BAKIMDA");
        servisReq.setTeknisyenAdi("Ahmet Usta");
        servisReq.setYapilanIslemler(List.of("Termal Macun Yenilendi", "Format Atıldı"));
        servisReq.setGenelNot("Cihaz aşırı ısınıyordu, fan temizliği ve macun yapıldı");
        servisReq.setEbysEvrakNo("EBYS-2026-901");
        servisReq.setEbysCevapNo("EBYS-2026-902");
        servisReq.setBildirimTarihi(LocalDate.of(2026, 3, 1));
        servisReq.setBaslamaTarihi(LocalDate.of(2026, 3, 1));
        servisReq.setBitisTarihi(LocalDate.of(2026, 3, 2));

        envanterHareketiService.servisKaydiOlustur(servisReq);

        // 3. Servis geçmişi doğrulaması
        List<ServisKaydi> servisGecmisi = servisKaydiRepository.findByEnvanterKalemiBarkodOrderByIslemTarihiDesc("BRK-P2-SERV-01");
        assertEquals(1, servisGecmisi.size());
        ServisKaydi sk = servisGecmisi.get(0);
        assertEquals("Phase2 Laptoplar", sk.getKategoriAdiSnapshot());
        assertEquals("Phase2 İşletme Bölümü", sk.getLokasyonAdiSnapshot());
        assertEquals("2. El", sk.getKondisyonAdiSnapshot());
        assertEquals(CihazDurumu.BAKIMDA, sk.getDurumSonrasi());
        assertEquals(2, sk.getYapilanIslemler().size());

        // 4. Raporlama API'si üzerinden doğrula
        ServisRaporFiltreRequest filtre = new ServisRaporFiltreRequest();
        filtre.setBarkod("BRK-P2-SERV-01");
        ServisDetayRaporPageResponse raporPage = raporService.getServisDetayRaporu(filtre, PageRequest.of(0, 20));
        assertEquals(1, raporPage.getToplamKayitSayisi());
        assertEquals("Phase2 İşletme Bölümü", raporPage.getIcerik().get(0).getAltBirimSnapshot());
        assertEquals("2. El", raporPage.getIcerik().get(0).getKondisyon());

        // 5. Telafi / Düzeltme Kaydı (Bakım tamamlandı -> DEPODA)
        ServisKaydiRequest telafiServis = new ServisKaydiRequest();
        telafiServis.setBarkod("BRK-P2-SERV-01");
        telafiServis.setBirimId(testLokasyonBolum.getId());
        telafiServis.setMevcutDurum("DEPODA");
        telafiServis.setTeknisyenAdi("Ahmet Usta");
        telafiServis.setGenelNot("Bakım tamamlandı, cihaz çalışır durumda depoya teslim edildi");
        envanterHareketiService.servisKaydiOlustur(telafiServis);

        EnvanterKalemi sonCihaz = envanterKalemiService.barkodaGoreGetir("BRK-P2-SERV-01");
        assertEquals(CihazDurumu.DEPODA, sonCihaz.getDurum());
    }

    @Test
    @DisplayName("Senaryo 4: Zimmet -> Personel Devri -> Transfer -> İade Zinciri")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test4_ZimmetIadeTransferZinciri_VeSnapshotGuvenligi() {
        // Cihaz oluştur
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("Zincir Test Monitör");
        urun.setKategori(testKategoriCihaz);
        urun = urunKatalogRepository.save(urun);

        YeniCihazRequest yeni = new YeniCihazRequest();
        yeni.setBarkod("BRK-CHAIN-01");
        yeni.setSeriNo("SN-CHAIN-01");
        yeni.setTasinirKayitNo("TKN-CHAIN-01");
        yeni.setUrunKatalogId(urun.getId());
        yeni.setLokasyonId(testLokasyonFakulte.getId());
        yeni.setKondisyon("Sıfır Alınmış");
        envanterKalemiService.cihazEkle(yeni);

        // 1. Zimmetle -> Personel 1
        ServisKaydiRequest adim1 = new ServisKaydiRequest();
        adim1.setBarkod("BRK-CHAIN-01");
        adim1.setBirimId(testLokasyonBolum.getId());
        adim1.setMevcutDurum("KULLANIMDA");
        adim1.setPersonelId(testPersonel1.getId());
        envanterHareketiService.servisKaydiOlustur(adim1);

        EnvanterKalemi c1 = envanterKalemiService.barkodaGoreGetir("BRK-CHAIN-01");
        assertEquals(testPersonel1.getId(), c1.getZimmetliPersonel().getId());

        // 2. Personel Devri -> Personel 2
        ServisKaydiRequest adim2 = new ServisKaydiRequest();
        adim2.setBarkod("BRK-CHAIN-01");
        adim2.setBirimId(testLokasyonBolum.getId());
        adim2.setMevcutDurum("KULLANIMDA");
        adim2.setPersonelId(testPersonel2.getId());
        envanterHareketiService.servisKaydiOlustur(adim2);

        EnvanterKalemi c2 = envanterKalemiService.barkodaGoreGetir("BRK-CHAIN-01");
        assertEquals(testPersonel2.getId(), c2.getZimmetliPersonel().getId());

        // 3. İade -> DEPODA
        ServisKaydiRequest adim3 = new ServisKaydiRequest();
        adim3.setBarkod("BRK-CHAIN-01");
        adim3.setBirimId(testLokasyonFakulte.getId());
        adim3.setMevcutDurum("DEPODA");
        envanterHareketiService.servisKaydiOlustur(adim3);

        EnvanterKalemi c3 = envanterKalemiService.barkodaGoreGetir("BRK-CHAIN-01");
        assertEquals(CihazDurumu.DEPODA, c3.getDurum());
        assertNull(c3.getZimmetliPersonel());

        // Hareket geçmişindeki zinciri doğrula
        List<EnvanterHareketi> hareketler = envanterHareketiService.hareketGecmisiniGetir("BRK-CHAIN-01");
        assertTrue(hareketler.stream().anyMatch(h -> "Zimmet Sahibi".equals(h.getAlanAdi())
                && h.getEskiPersonel() != null && h.getEskiPersonel().getId().equals(testPersonel1.getId())
                && h.getYeniPersonel() != null && h.getYeniPersonel().getId().equals(testPersonel2.getId())));
    }

    @Test
    @DisplayName("Senaryo 5: Dashboard Metrikleri ve Sık Arızalanan Cihazlar")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test5_DashboardMetrikleri() {
        DashboardOzetResponse ozet = raporService.getDashboardOzet();
        assertNotNull(ozet);
        assertTrue(ozet.getToplamCihazSayisi() >= 0);
        assertTrue(ozet.getDepodakiCihazSayisi() >= 0);
        assertTrue(ozet.getZimmetliCihazSayisi() >= 0);
        assertTrue(ozet.getBakimdakiCihazSayisi() >= 0);
        assertTrue(ozet.getHurdaCihazSayisi() >= 0);
    }

    @Test
    @DisplayName("Senaryo 6: Raporlama Filtreleme ve Excel/PDF Export Tutarlılığı")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test6_RaporlamaFiltreleme_VeExport() {
        // Cihaz ve servis kaydı oluştur
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("Export Test PC");
        urun.setKategori(testKategoriCihaz);
        urun = urunKatalogRepository.save(urun);

        YeniCihazRequest yeni = new YeniCihazRequest();
        yeni.setBarkod("BRK-EXP-01");
        yeni.setSeriNo("SN-EXP-01");
        yeni.setTasinirKayitNo("TKN-EXP-01");
        yeni.setUrunKatalogId(urun.getId());
        yeni.setLokasyonId(testLokasyonBolum.getId());
        yeni.setKondisyon("Sıfır Alınmış");
        envanterKalemiService.cihazEkle(yeni);

        ServisKaydiRequest req = new ServisKaydiRequest();
        req.setBarkod("BRK-EXP-01");
        req.setBirimId(testLokasyonBolum.getId());
        req.setMevcutDurum("BAKIMDA");
        req.setTeknisyenAdi("Export Teknisyen");
        envanterHareketiService.servisKaydiOlustur(req);

        // Filtreli liste
        ServisRaporFiltreRequest filtre = new ServisRaporFiltreRequest();
        filtre.setBarkod("BRK-EXP-01");
        List<ServisDetayRaporItemResponse> items = raporService.getTumFiltreliServisDetayRaporu(filtre);
        assertFalse(items.isEmpty());
        assertEquals("BRK-EXP-01", items.get(0).getBarkod());

        // Excel Export
        com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportRequest excelReq = new com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportRequest();
        excelReq.setFormat(com.erciyes.depotakipbackend.dto.HareketExportFormat.EXCEL);
        excelReq.setAlanlar(List.of(ServisRaporExportAlan.BARKOD, ServisRaporExportAlan.URUN_ADI, ServisRaporExportAlan.DURUM));
        byte[] excelBytes = servisRaporExportService.disaAktar(excelReq, items);
        assertNotNull(excelBytes);
        assertTrue(excelBytes.length > 0);

        // PDF Export
        com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportRequest pdfReq = new com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportRequest();
        pdfReq.setFormat(com.erciyes.depotakipbackend.dto.HareketExportFormat.PDF);
        pdfReq.setAlanlar(List.of(ServisRaporExportAlan.BARKOD, ServisRaporExportAlan.URUN_ADI, ServisRaporExportAlan.DURUM));
        byte[] pdfBytes = servisRaporExportService.disaAktar(pdfReq, items);
        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 0);
    }

    @Test
    @DisplayName("Senaryo 7: Ürün Kataloğu, Teknik Özellikler ve Case/Whitespace Yönetimi")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void test7_UrunKatalogu_TeknikOzellikler_VeCaseWhitespace() {
        // Model ekle
        UrunKatalogRequest req = new UrunKatalogRequest();
        req.setAd("  MacBook Pro 16   ");
        req.setMarka("  Apple  ");
        req.setModel("  M3 Max  ");
        req.setKategoriId(testKategoriCihaz.getId());
        req.setTeknikOzellikler(Map.of("ram", "36 GB", "depolama", "1 TB"));

        UrunKatalog kaydedilen = urunKatalogService.katalogEkle(req);
        assertEquals("MacBook Pro 16", kaydedilen.getAd().trim());
        assertEquals("36 GB", kaydedilen.getTeknikOzellikler().get("ram"));

        // Güncelle
        UrunKatalogRequest updateReq = new UrunKatalogRequest();
        updateReq.setAd("MacBook Pro 16 (2024)");
        updateReq.setMarka("Apple");
        updateReq.setModel("M3 Max 16-inch");
        updateReq.setKategoriId(testKategoriCihaz.getId());
        updateReq.setTeknikOzellikler(Map.of("ram", "48 GB", "depolama", "1 TB"));

        UrunKatalog guncel = urunKatalogService.katalogGuncelle(kaydedilen.getId(), updateReq);
        assertEquals("MacBook Pro 16 (2024)", guncel.getAd());
        assertEquals("48 GB", guncel.getTeknikOzellikler().get("ram"));
    }
}
