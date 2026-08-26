package com.erciyes.depotakipbackend;

import com.erciyes.depotakipbackend.dto.*;
import com.erciyes.depotakipbackend.entity.*;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
public class Phase1MasterDataAndSecurityRegressionTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ListeDegeriService listeDegeriService;

    @Autowired
    private ListeDegeriRepository listeDegeriRepository;

    @Autowired
    private TeknikOzellikAlaniService teknikOzellikAlaniService;

    @Autowired
    private TeknikOzellikAlaniRepository teknikOzellikAlaniRepository;

    @Autowired
    private PersonelService personelService;

    @Autowired
    private PersonelRepository personelRepository;

    @Autowired
    private SystemUserService systemUserService;

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private LocationService locationService;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private UrunKatalogRepository urunKatalogRepository;

    @Autowired
    private EnvanterKalemiRepository envanterKalemiRepository;

    @Autowired
    private EnvanterHareketiRepository envanterHareketiRepository;

    @Autowired
    private ServisKaydiRepository servisKaydiRepository;

    @Autowired
    private ServisKaydiYapilanIslemRepository servisKaydiYapilanIslemRepository;

    @Test
    void test1_ListeDegeri_Kullanilmadiysa_HardDelete_Yapilmali() {
        ListeDegeri ld = listeDegeriService.degerEkle("TEST_LISTE_1", "DEGER_A");
        Long id = ld.getId();
        assertTrue(listeDegeriRepository.existsById(id));

        listeDegeriService.degerSil(id);
        assertFalse(listeDegeriRepository.existsById(id), "Kullanılmamış değer fiziksel olarak silinmeli");
    }

    @Test
    void test2_ListeDegeri_EnvanterKondisyondaKullanildiysa_HardDeleteEngellenmeli_AktifFalseOlmali() {
        ListeDegeri ld = listeDegeriService.degerEkle("DURUM", "OZEL_KONDISYON_TEST");
        Category cat = categoryService.kategoriEkle("Kategori Test 2", "kat_test_2", "Açıklama", KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog uk = new UrunKatalog();
        uk.setAd("Model Test 2");
        uk.setKategori(cat);
        uk = urunKatalogRepository.save(uk);

        EnvanterKalemi ek = new EnvanterKalemi();
        ek.setBarkod("BARKOD_LD_TEST_2");
        ek.setUrunKatalog(uk);
        ek.setDurum(CihazDurumu.DEPODA);
        ek.setDurumDegeri(ld);
        envanterKalemiRepository.save(ek);

        listeDegeriService.degerSil(ld.getId());

        ListeDegeri guncel = listeDegeriRepository.findById(ld.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "Kullanımda olan ListeDegeri hard delete edilmemeli, aktif=false olmalı");
    }

    @Test
    void test3_ListeDegeri_ServisYapilanIslemdeKullanildiysa_HardDeleteEngellenmeli_AktifFalseOlmali() {
        ListeDegeri islemLd = listeDegeriService.degerEkle("YAPILAN_ISLEMLER", "TERMAL_MACUN_YENILEME_TEST");
        Category cat = categoryService.kategoriEkle("Kategori Test 3", "kat_test_3", "Açıklama", KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog uk = new UrunKatalog();
        uk.setAd("Model Test 3");
        uk.setKategori(cat);
        uk = urunKatalogRepository.save(uk);

        EnvanterKalemi ek = new EnvanterKalemi();
        ek.setBarkod("BARKOD_LD_TEST_3");
        ek.setUrunKatalog(uk);
        ek.setDurum(CihazDurumu.DEPODA);
        ek = envanterKalemiRepository.save(ek);

        Location loc = locationRepository.findAll().get(0);
        SystemUser user = systemUserRepository.findAll().get(0);
        ServisKaydi sk = new ServisKaydi();
        sk.setEnvanterKalemi(ek);
        sk.setIslemYapan(user);
        sk.setAnaBirimLokasyon(loc);
        sk.setLokasyon(loc);
        sk.setAnaBirimAdiSnapshot("Mühendislik Fakültesi");
        sk.setKategoriAdiSnapshot("Test Kategori");
        sk.setLokasyonAdiSnapshot("Lab 1");
        sk.setLokasyonPathSnapshot("fakulte.bolum.lab1");
        sk.setKategori(cat);
        sk.setDurumSonrasi(CihazDurumu.DEPODA);
        sk = servisKaydiRepository.save(sk);

        ServisKaydiYapilanIslem yi = new ServisKaydiYapilanIslem();
        yi.setServisKaydi(sk);
        yi.setListeDegeri(islemLd);
        yi.setIslemAdiSnapshot(islemLd.getDeger());
        servisKaydiYapilanIslemRepository.save(yi);

        listeDegeriService.degerSil(islemLd.getId());

        ListeDegeri guncel = listeDegeriRepository.findById(islemLd.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "Servis yapılan işlemde kullanılan değer aktif=false olmalı");
    }

    @Test
    void test4_ListeDegeri_UrunKatalogJSONBdeKullanildiysa_HardDeleteEngellenmeli_AktifFalseOlmali() {
        Category cat = categoryService.kategoriEkle("RAM Kategori 4", "ram_kat_4", "RAM", KategoriTipi.IZLENEBILIR_CIHAZ);
        TeknikOzellikAlaniRequest toaReq = new TeknikOzellikAlaniRequest();
        toaReq.setKategoriId(cat.getId());
        toaReq.setAlanEtiketi("Kapasite");
        toaReq.setSecenekler(List.of("16 GB", "32 GB"));
        TeknikOzellikAlani toa = teknikOzellikAlaniService.alanEkle(toaReq);

        ListeDegeri ld16 = listeDegeriRepository.findByListeAnahtariAndDeger(cat.getId() + ":" + toa.getAlanAnahtari(), "16 GB").orElseThrow();

        UrunKatalog uk = new UrunKatalog();
        uk.setAd("Kingston 16GB DDR4");
        uk.setKategori(cat);
        uk.setTeknikOzellikler(Map.of(toa.getAlanAnahtari(), "16 GB"));
        urunKatalogRepository.save(uk);

        listeDegeriService.degerSil(ld16.getId());

        ListeDegeri guncel = listeDegeriRepository.findById(ld16.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "JSONB içinde kullanılan seçenek silinememeli, aktif=false olmalı");
    }

    @Test
    void test5_ListeDegeri_PasifDeger_AyniDegerleTekrarEklendiginde_ReaktiveEdilmeli() {
        ListeDegeri ld = listeDegeriService.degerEkle("DURUM", "GECICI_DURUM_TEST");
        ld.setAktif(false);
        listeDegeriRepository.save(ld);

        ListeDegeri reaktive = listeDegeriService.degerEkle("DURUM", "GECICI_DURUM_TEST");
        assertEquals(ld.getId(), reaktive.getId(), "Aynı ID reaktive edilmeli");
        assertTrue(reaktive.isAktif(), "Kayıt yeniden aktif olmalı");
    }

    @Test
    void test6_TeknikOzellikAlani_Kullanilmadiysa_HardDelete_Yapilmali() {
        Category cat = categoryService.kategoriEkle("Kat Test 6", "kat_test_6", "", KategoriTipi.IZLENEBILIR_CIHAZ);
        TeknikOzellikAlaniRequest toaReq = new TeknikOzellikAlaniRequest();
        toaReq.setKategoriId(cat.getId());
        toaReq.setAlanEtiketi("Renk");
        TeknikOzellikAlani toa = teknikOzellikAlaniService.alanEkle(toaReq);

        teknikOzellikAlaniService.alanSil(toa.getId());
        assertFalse(teknikOzellikAlaniRepository.existsById(toa.getId()), "Kullanılmamış alan fiziksel olarak silinmeli");
    }

    @Test
    void test7_TeknikOzellikAlani_Kullanildiysa_PasifeAlinmali_JSONBSabitiBozulmamali() {
        Category cat = categoryService.kategoriEkle("Kat Test 7", "kat_test_7", "", KategoriTipi.IZLENEBILIR_CIHAZ);
        TeknikOzellikAlaniRequest toaReq = new TeknikOzellikAlaniRequest();
        toaReq.setKategoriId(cat.getId());
        toaReq.setAlanEtiketi("Soket");
        TeknikOzellikAlani toa = teknikOzellikAlaniService.alanEkle(toaReq);

        UrunKatalog uk = new UrunKatalog();
        uk.setAd("Intel Core i5");
        uk.setKategori(cat);
        uk.setTeknikOzellikler(Map.of(toa.getAlanAnahtari(), "LGA1700"));
        urunKatalogRepository.save(uk);

        teknikOzellikAlaniService.alanSil(toa.getId());

        TeknikOzellikAlani guncel = teknikOzellikAlaniRepository.findById(toa.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "Kullanılmış teknik özellik alanı aktif=false yapılmalı");
    }

    @Test
    void test8_TeknikOzellikAlani_Guncelleme_AlanEtiketiDegismeli_AlanAnahtariImmutableKalmali() {
        Category cat = categoryService.kategoriEkle("Kat Test 8", "kat_test_8", "", KategoriTipi.IZLENEBILIR_CIHAZ);
        TeknikOzellikAlaniRequest toaReq = new TeknikOzellikAlaniRequest();
        toaReq.setKategoriId(cat.getId());
        toaReq.setAlanEtiketi("Hafıze");
        TeknikOzellikAlani toa = teknikOzellikAlaniService.alanEkle(toaReq);
        String orijinalAnahtar = toa.getAlanAnahtari();

        TeknikOzellikAlaniGuncelleRequest guncelleReq = new TeknikOzellikAlaniGuncelleRequest();
        guncelleReq.setAlanEtiketi("Hafıza");
        TeknikOzellikAlani guncel = teknikOzellikAlaniService.alanGuncelle(toa.getId(), guncelleReq);

        assertEquals("Hafıza", guncel.getAlanEtiketi());
        assertEquals(orijinalAnahtar, guncel.getAlanAnahtari(), "Slug anahtar JSONB uyumluluğu için ASLA değişmemeli");
    }

    @Test
    void test9_Personel_ZimmetliDemirbasiVarsa_PasifeAlinamamali_HataVermeli() {
        PersonelRequest req = new PersonelRequest();
        req.setAd("Ali");
        req.setSoyad("Yılmaz");
        req.setSicilNo("SICIL_TEST_9");
        Personel p = personelService.personelEkle(req);

        Category cat = categoryService.kategoriEkle("Kat Test 9", "kat_test_9", "", KategoriTipi.IZLENEBILIR_CIHAZ);
        UrunKatalog uk = new UrunKatalog();
        uk.setAd("Model Test 9");
        uk.setKategori(cat);
        uk = urunKatalogRepository.save(uk);

        EnvanterKalemi ek = new EnvanterKalemi();
        ek.setBarkod("BARKOD_P_TEST_9");
        ek.setUrunKatalog(uk);
        ek.setDurum(CihazDurumu.KULLANIMDA);
        ek.setZimmetliPersonel(p);
        envanterKalemiRepository.save(ek);

        PersonelRequest guncelle = new PersonelRequest();
        guncelle.setAd("Ali");
        guncelle.setSoyad("Yılmaz");
        guncelle.setSicilNo("SICIL_TEST_9");
        guncelle.setAktif(false);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            personelService.personelGuncelle(p.getId(), guncelle);
        });
        assertTrue(ex.getMessage().contains("zimmetli demirbaş"));
    }

    @Test
    void test10_Personel_GecmisHareketiVarsa_HardDeleteEngellenmeli_PasifeAlinmali() {
        PersonelRequest req = new PersonelRequest();
        req.setAd("Mehmet");
        req.setSoyad("Demir");
        req.setSicilNo("SICIL_TEST_10");
        Personel p = personelService.personelEkle(req);

        SystemUser user = systemUserRepository.findAll().get(0);
        EnvanterHareketi h = new EnvanterHareketi();
        h.setIslemTipi(IslemTipi.ZIMMETLEME);
        h.setYeniPersonel(p);
        h.setIslemYapan(user);
        envanterHareketiRepository.save(h);

        // force=false iken silmeyi reddeder
        assertThrows(IllegalStateException.class, () -> personelService.personelSil(p.getId(), false));

        // force=true ile güvenle pasife alır
        personelService.personelSil(p.getId(), true);

        Personel guncel = personelRepository.findById(p.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "Geçmiş hareketi olan personel aktif=false olmalı");
    }

    @Test
    void test11_Personel_HicbirReferansiYoksa_HardDeleteYapilmali() {
        PersonelRequest req = new PersonelRequest();
        req.setAd("Can");
        req.setSoyad("Kaya");
        req.setSicilNo("SICIL_TEST_11");
        Personel p = personelService.personelEkle(req);

        personelService.personelSil(p.getId(), false);
        assertFalse(personelRepository.existsById(p.getId()), "Referansı olmayan personel fiziksel silinmeli");
    }

    @Test
    void test12_SystemUser_PasifeAlindiginda_LoginOlamaz_GecmisIslemleriKorunur() {
        SystemUserRequest req = new SystemUserRequest();
        req.setUsername("pasif_test_user_12");
        req.setPassword("Password123!");
        req.setRole("DEPO");
        SystemUser user = systemUserService.kullaniciOlustur(req);

        EnvanterHareketi h = new EnvanterHareketi();
        h.setIslemTipi(IslemTipi.KAYIT_OLUSTURULDU);
        h.setIslemYapan(user);
        envanterHareketiRepository.save(h);

        SystemUserGuncelleRequest guncelle = new SystemUserGuncelleRequest();
        guncelle.setAktif(false);
        systemUserService.kullaniciGuncelle(user.getId(), guncelle);

        SystemUser guncel = systemUserRepository.findById(user.getId()).orElseThrow();
        assertFalse(guncel.isAktif());
        assertFalse(guncel.isEnabled(), "Spring Security isEnabled aktif alanına bağlı olmalı");
    }

    @Test
    @WithMockUser(username = "admin_aktif_test", authorities = {"ADMIN"})
    void test13_SystemUser_KendiniPasifeAlamaz_HataVermeli() {
        SystemUser admin = new SystemUser();
        admin.setUsername("admin_aktif_test");
        admin.setPassword("123456");
        admin.setRole("ADMIN");
        admin.setAktif(true);
        admin = systemUserRepository.save(admin);

        SystemUserGuncelleRequest req = new SystemUserGuncelleRequest();
        req.setAktif(false);

        Long adminId = admin.getId();
        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            systemUserService.kullaniciGuncelle(adminId, req);
        });
        assertTrue(ex.getMessage().contains("Kendi hesabınızı pasife alamazsınız"));
    }

    @Test
    void test14_Lokasyon_AktifChildVarsa_PasifeAlinamaz_HataVermeli() {
        LocationRequest parentReq = new LocationRequest();
        parentReq.setName("Fakulte 14");
        parentReq.setPath("fakulte14");
        Location parent = locationService.lokasyonEkle(parentReq);

        LocationRequest childReq = new LocationRequest();
        childReq.setName("Bolum 14");
        childReq.setPath("fakulte14.bolum14");
        locationService.lokasyonEkle(childReq);

        LocationRequest guncelle = new LocationRequest();
        guncelle.setAktif(false);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            locationService.lokasyonGuncelle(parent.getId(), guncelle);
        });
        assertTrue(ex.getMessage().contains("aktif alt birimler bulunmaktadır"));
    }

    @Test
    void test15_Lokasyon_UstBirimPasifken_AltBirimAktiflestirilemez_HataVermeli() {
        LocationRequest parentReq = new LocationRequest();
        parentReq.setName("Fakulte 15");
        parentReq.setPath("fakulte15");
        Location parent = locationService.lokasyonEkle(parentReq);

        LocationRequest childReq = new LocationRequest();
        childReq.setName("Bolum 15");
        childReq.setPath("fakulte15.bolum15");
        childReq.setAktif(false);
        Location child = locationService.lokasyonEkle(childReq);

        // Parent'ı pasife al (child zaten pasif olduğu için izin verilir)
        LocationRequest parentPasif = new LocationRequest();
        parentPasif.setAktif(false);
        locationService.lokasyonGuncelle(parent.getId(), parentPasif);

        // Şimdi child'ı aktifleştirmeyi dene
        LocationRequest childAktif = new LocationRequest();
        childAktif.setAktif(true);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            locationService.lokasyonGuncelle(child.getId(), childAktif);
        });
        assertTrue(ex.getMessage().contains("üst birim"));
    }

    @Test
    void test16_Lokasyon_GecmisHareketVarsa_ForceDeleteBileOlsa_FKlerNullYapilmaz_PasifeAlinir() {
        LocationRequest req = new LocationRequest();
        req.setName("Lokasyon 16");
        req.setPath("lokasyon16");
        Location loc = locationService.lokasyonEkle(req);

        SystemUser user = systemUserRepository.findAll().get(0);
        EnvanterHareketi h = new EnvanterHareketi();
        h.setIslemTipi(IslemTipi.YER_DEGISIMI);
        h.setYeniLokasyon(loc);
        h.setIslemYapan(user);
        h = envanterHareketiRepository.save(h);

        locationService.lokasyonSil(loc.getId(), true);

        Location guncel = locationRepository.findById(loc.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "Geçmiş hareketi olan lokasyon aktif=false olmalı");

        EnvanterHareketi guncelH = envanterHareketiRepository.findById(h.getId()).orElseThrow();
        assertNotNull(guncelH.getYeniLokasyon(), "Denetim izi (Audit FK) NULL yapılmamalı, korunmalı!");
    }

    @Test
    void test17_Kategori_AktifChildVarsa_PasifeAlinamaz_HataVermeli() {
        CategoryRequest parentReq = new CategoryRequest();
        parentReq.setName("Donanim 17");
        parentReq.setPath("donanim17");
        Category parent = categoryService.kategoriEkle(parentReq);

        CategoryRequest childReq = new CategoryRequest();
        childReq.setName("Ekran Karti 17");
        childReq.setPath("donanim17.ekrankarti17");
        categoryService.kategoriEkle(childReq);

        CategoryRequest guncelle = new CategoryRequest();
        guncelle.setAktif(false);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            categoryService.kategoriGuncelle(parent.getId(), guncelle);
        });
        assertTrue(ex.getMessage().contains("aktif alt kategoriler"));
    }

    @Test
    void test18_AuthMe_AktifKullaniciBilgilerini_Ve_RolunuDonmeli() throws Exception {
        SystemUser user = new SystemUser();
        user.setUsername("auth_test_user_18");
        user.setPassword(systemUserService.kullaniciOlustur(new SystemUserRequest("auth_test_user_18", "Pass1234!", "DEPO")).getPassword());
        user.setRole("DEPO");
        user.setAktif(true);

        mockMvc.perform(get("/api/v1/auth/me")
                        .with(httpBasic("auth_test_user_18", "Pass1234!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("auth_test_user_18"))
                .andExpect(jsonPath("$.role").value("DEPO"))
                .andExpect(jsonPath("$.aktif").value(true));
    }

    @Test
    void test19_RBAC_DepoRolu_MasterDataYazmaEndpointlerine_403Almali() throws Exception {
        systemUserService.kullaniciOlustur(new SystemUserRequest("depo_rbac_test_19", "Depo1234!", "DEPO"));

        CategoryRequest catReq = new CategoryRequest();
        catReq.setName("Yetkisiz Kategori 19");
        catReq.setPath("yetkisiz19");

        mockMvc.perform(post("/api/v1/kategori/ekle")
                        .with(httpBasic("depo_rbac_test_19", "Depo1234!"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(catReq)))
                .andExpect(status().isForbidden());
    }

    @Test
    void test20_DropdownSemantics_SadeceAktiflerTrue_PasifleriGetirmemeli_SadeceAktiflerFalse_HepsiniGetirmeli() {
        ListeDegeri aktifLd = listeDegeriService.degerEkle("DURUM_SEMANTICS", "AKTIF_DURUM_20");
        ListeDegeri pasifLd = listeDegeriService.degerEkle("DURUM_SEMANTICS", "PASIF_DURUM_20");
        pasifLd.setAktif(false);
        listeDegeriRepository.save(pasifLd);

        List<ListeDegeri> sadeceAktifler = listeDegeriService.listeGetir("DURUM_SEMANTICS", true);
        List<ListeDegeri> tumu = listeDegeriService.listeGetir("DURUM_SEMANTICS", false);

        assertTrue(sadeceAktifler.stream().anyMatch(l -> l.getDeger().equals("AKTIF_DURUM_20")));
        assertFalse(sadeceAktifler.stream().anyMatch(l -> l.getDeger().equals("PASIF_DURUM_20")));

        assertTrue(tumu.stream().anyMatch(l -> l.getDeger().equals("AKTIF_DURUM_20")));
        assertTrue(tumu.stream().anyMatch(l -> l.getDeger().equals("PASIF_DURUM_20")));
    }

    @Test
    void test21_ListeDegeri_KullanilmisDegerRenameEdilirse_EskiDegerKorunmali_YeniDegerOlusturulmali() {
        Category cat = categoryService.kategoriEkle("RAM Kat 21", "ram_kat_21", "", KategoriTipi.IZLENEBILIR_CIHAZ);
        TeknikOzellikAlaniRequest toaReq = new TeknikOzellikAlaniRequest();
        toaReq.setKategoriId(cat.getId());
        toaReq.setAlanEtiketi("Kapasite");
        toaReq.setSecenekler(List.of("18 GB"));
        TeknikOzellikAlani toa = teknikOzellikAlaniService.alanEkle(toaReq);

        ListeDegeri ld18 = listeDegeriRepository.findByListeAnahtariAndDeger(cat.getId() + ":" + toa.getAlanAnahtari(), "18 GB").orElseThrow();

        // 18 GB RAM'i bir üründe kullanalım
        UrunKatalog uk = new UrunKatalog();
        uk.setAd("DDR4 18GB RAM");
        uk.setKategori(cat);
        uk.setTeknikOzellikler(Map.of(toa.getAlanAnahtari(), "18 GB"));
        urunKatalogRepository.save(uk);

        // Kullanılmış 18 GB değerini 16 GB olarak yeniden adlandırmayı deneyelim
        ListeDegeriGuncelleRequest guncelle = new ListeDegeriGuncelleRequest();
        guncelle.setDeger("16 GB");
        ListeDegeri yeniLd = listeDegeriService.degerGuncelle(ld18.getId(), guncelle);

        // Eski kayıt pasif olarak korunmalı
        ListeDegeri eskiKayit = listeDegeriRepository.findById(ld18.getId()).orElseThrow();
        assertEquals("18 GB", eskiKayit.getDeger());
        assertFalse(eskiKayit.isAktif(), "Eski 18 GB kaydı aktif=false olarak arşivlenmeli");

        // Yeni kayıt oluşturulmuş ve aktif olmalı
        assertEquals("16 GB", yeniLd.getDeger());
        assertTrue(yeniLd.isAktif());
        assertNotEquals(ld18.getId(), yeniLd.getId());

        // Üründeki teknik özellik JSONB bozulmadan 18 GB kalmalı (sessizce tahrif edilmemeli)
        UrunKatalog guncelUk = urunKatalogRepository.findById(uk.getId()).orElseThrow();
        assertEquals("18 GB", guncelUk.getTeknikOzellikler().get(toa.getAlanAnahtari()));
    }

    @Test
    void test22_Kategori_UstKategoriPasifken_AltKategoriAktiflestirilemez_HataVermeli() {
        CategoryRequest parentReq = new CategoryRequest();
        parentReq.setName("Ust Kat 22");
        parentReq.setPath("ust22");
        Category parent = categoryService.kategoriEkle(parentReq);

        CategoryRequest childReq = new CategoryRequest();
        childReq.setName("Alt Kat 22");
        childReq.setPath("ust22.alt22");
        childReq.setAktif(false);
        Category child = categoryService.kategoriEkle(childReq);

        // Parent'ı pasife al
        CategoryRequest parentPasif = new CategoryRequest();
        parentPasif.setAktif(false);
        categoryService.kategoriGuncelle(parent.getId(), parentPasif);

        // Child'ı aktifleştirmeye çalış
        CategoryRequest childAktif = new CategoryRequest();
        childAktif.setAktif(true);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            categoryService.kategoriGuncelle(child.getId(), childAktif);
        });
        assertTrue(ex.getMessage().contains("üst kategori"));
    }

    @Test
    void test23_Kategori_GecmisReferansiVarsa_ForceDeleteBileOlsa_PasifeAlinmali() {
        CategoryRequest req = new CategoryRequest();
        req.setName("Kat 23");
        req.setPath("kat23");
        Category cat = categoryService.kategoriEkle(req);

        UrunKatalog uk = new UrunKatalog();
        uk.setAd("Model 23");
        uk.setKategori(cat);
        urunKatalogRepository.save(uk);

        categoryService.kategoriSil(cat.getId(), true);

        Category guncel = categoryRepository.findById(cat.getId()).orElseThrow();
        assertFalse(guncel.isAktif(), "Ürünü olan kategori fiziksel silinmemeli, aktif=false olmalı");
    }

    @Test
    void test24_SystemUser_PasifKullanici_AuthMeVeAuthenticatedEndpointlereErisememeli() throws Exception {
        systemUserService.kullaniciOlustur(new SystemUserRequest("pasif_security_test_24", "Pass2424!", "DEPO"));
        SystemUser user = systemUserRepository.findByUsername("pasif_security_test_24").orElseThrow();

        SystemUserGuncelleRequest guncelle = new SystemUserGuncelleRequest();
        guncelle.setAktif(false);
        systemUserService.kullaniciGuncelle(user.getId(), guncelle);

        mockMvc.perform(get("/api/v1/auth/me")
                        .with(httpBasic("pasif_security_test_24", "Pass2424!")))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/envanter/liste")
                        .with(httpBasic("pasif_security_test_24", "Pass2424!")))
                .andExpect(status().isUnauthorized());
    }
}
