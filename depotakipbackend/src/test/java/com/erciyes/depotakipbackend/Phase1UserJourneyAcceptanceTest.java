package com.erciyes.depotakipbackend;

import com.erciyes.depotakipbackend.dto.*;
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
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
public class Phase1UserJourneyAcceptanceTest {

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
    private CategoryService categoryService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private LocationService locationService;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private UrunKatalogRepository urunKatalogRepository;

    @Autowired
    private EnvanterKalemiRepository envanterKalemiRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Category testKategori;
    private Location testFakulte;
    private Location testBolum;

    @BeforeEach
    void setUp() {
        CategoryRequest catReq = new CategoryRequest();
        catReq.setName("Acceptance Bilgisayarlar");
        catReq.setPath("acceptance_bilgisayarlar");
        catReq.setDescription("Açıklama");
        catReq.setTip("IZLENEBILIR_CIHAZ");
        testKategori = categoryService.kategoriEkle(catReq);

        LocationRequest fakReq = new LocationRequest();
        fakReq.setName("Acceptance Mühendislik Fakültesi");
        fakReq.setPath("acceptance_muh_fak");
        fakReq.setDescription("Fakülte");
        testFakulte = locationService.lokasyonEkle(fakReq);

        LocationRequest bolReq = new LocationRequest();
        bolReq.setName("Acceptance Bilgisayar Bölümü");
        bolReq.setPath("acceptance_muh_fak.bilgisayar");
        bolReq.setDescription("Bölüm");
        testBolum = locationService.lokasyonEkle(bolReq);
    }

    @Test
    @DisplayName("Senaryo 1: RAM Teknik Özellik ve Liste Değeri Yaşam Döngüsü & Safe Rename")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void testScenario1_RamTeknikOzellikVeListeDegeriAkisi() throws Exception {
        // 1. RAM teknik özellik alanı oluştur
        TeknikOzellikAlaniRequest ramReq = new TeknikOzellikAlaniRequest();
        ramReq.setKategoriId(testKategori.getId());
        ramReq.setAlanEtiketi("RAM");
        ramReq.setSecenekler(List.of("4 GB", "8 GB"));
        TeknikOzellikAlani ramAlani = teknikOzellikAlaniService.alanEkle(ramReq);
        assertEquals("ram", ramAlani.getAlanAnahtari());
        assertTrue(ramAlani.getAlanEtiketi().equalsIgnoreCase("RAM"));

        // 2. Yanlışlıkla "18 GB" seçeneği ekle
        String ramListeKey = testKategori.getId() + ":ram";
        ListeDegeri yanlisDeger = listeDegeriService.degerEkle(ramListeKey, "18 GB");
        assertEquals("18 GB", yanlisDeger.getDeger());
        assertTrue(yanlisDeger.isAktif());

        // 3. Henüz kullanılmamış 18 GB değerini 16 GB olarak düzenle (Direct rename)
        ListeDegeriGuncelleRequest duzeltReq = new ListeDegeriGuncelleRequest();
        duzeltReq.setDeger("16 GB");
        duzeltReq.setAktif(true);
        ListeDegeri duzeltilmis = listeDegeriService.degerGuncelle(yanlisDeger.getId(), duzeltReq);
        assertEquals(yanlisDeger.getId(), duzeltilmis.getId(), "Kullanılmamış değer doğrudan aynı id ile güncellenmeli");
        assertEquals("16 GB", duzeltilmis.getDeger());
        assertTrue(duzeltilmis.isAktif());

        // UI'da sadece aktifler istendiğinde 16 GB görünmeli, 18 GB görünmemeli
        List<ListeDegeri> aktifSecenekler = listeDegeriService.listeGetir(ramListeKey, true);
        assertTrue(aktifSecenekler.stream().anyMatch(d -> d.getDeger().equals("16 GB")));
        assertFalse(aktifSecenekler.stream().anyMatch(d -> d.getDeger().equals("18 GB")));

        // 4. 16 GB değerini bir ürün/model üzerinde kullan
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("Test Laptop 16GB");
        urun.setKategori(testKategori);
        urun.setMarka("Dell");
        urun.setModel("Latitude");
        urun.setTeknikOzellikler(Map.of("ram", "16 GB"));
        urun = urunKatalogRepository.save(urun);
        assertEquals("16 GB", urun.getTeknikOzellikler().get("ram"));

        // 5. Bu kullanılmış 16 GB değerini 32 GB olarak değiştirmeyi dene (Used safe rename)
        ListeDegeriGuncelleRequest safeRenameReq = new ListeDegeriGuncelleRequest();
        safeRenameReq.setDeger("32 GB");
        safeRenameReq.setAktif(true);
        ListeDegeri safeRenameSonuc = listeDegeriService.degerGuncelle(duzeltilmis.getId(), safeRenameReq);
        assertNotEquals(duzeltilmis.getId(), safeRenameSonuc.getId(), "Kullanılmış değer yeni bir id ile oluşturulmalı");
        assertEquals("32 GB", safeRenameSonuc.getDeger());
        assertTrue(safeRenameSonuc.isAktif());

        // 6. Eski değerin pasife alındığını ve geçmiş üründe korunduğunu kontrol et
        ListeDegeri eskiDeger = listeDegeriRepository.findById(duzeltilmis.getId()).orElseThrow();
        assertFalse(eskiDeger.isAktif(), "Eski 16 GB değeri pasife alınmış olmalı");

        UrunKatalog urunSonHali = urunKatalogRepository.findById(urun.getId()).orElseThrow();
        assertEquals("16 GB", urunSonHali.getTeknikOzellikler().get("ram"), "Eski ürün JSONB teknik özelliği 16 GB olarak korunmalı");

        // 7. Yeni değer yeni formlarda kullanılabilirken (sadeceAktifler=true) eski pasif değer görünmemeli
        List<ListeDegeri> yeniAktifSecenekler = listeDegeriService.listeGetir(ramListeKey, true);
        assertTrue(yeniAktifSecenekler.stream().anyMatch(d -> d.getDeger().equals("32 GB")));
        assertFalse(yeniAktifSecenekler.stream().anyMatch(d -> d.getDeger().equals("16 GB")));

        // 8. Yönetim ekranında (sadeceAktifler=false) pasif değer hâlâ görülebilmeli
        List<ListeDegeri> tumSecenekler = listeDegeriService.listeGetir(ramListeKey, false);
        assertTrue(tumSecenekler.stream().anyMatch(d -> d.getDeger().equals("16 GB") && !d.isAktif()));
        assertTrue(tumSecenekler.stream().anyMatch(d -> d.getDeger().equals("32 GB") && d.isAktif()));
    }

    @Test
    @DisplayName("Senaryo 2: Teknik Özellik Alanı 'Hafıze' -> 'Hafıza' Düzeltme ve Pasife Alma")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void testScenario2_TeknikOzellikAlaniHafizeToHafizaVePasifeAlma() throws Exception {
        // 1. 'Hafıze' ve 'Tip' alanları oluştur
        TeknikOzellikAlaniRequest hafizeReq = new TeknikOzellikAlaniRequest();
        hafizeReq.setKategoriId(testKategori.getId());
        hafizeReq.setAlanEtiketi("Hafıze");
        hafizeReq.setSecenekler(List.of("256 GB", "512 GB"));
        TeknikOzellikAlani hafizeAlani = teknikOzellikAlaniService.alanEkle(hafizeReq);
        assertEquals("hafize", hafizeAlani.getAlanAnahtari());
        assertEquals("Hafıze", hafizeAlani.getAlanEtiketi());

        // 2. Yanlış etiketli alanı 'Hafıza' olarak düzelt
        TeknikOzellikAlaniGuncelleRequest guncelReq = new TeknikOzellikAlaniGuncelleRequest();
        guncelReq.setAlanEtiketi("Hafıza");
        guncelReq.setAktif(true);
        TeknikOzellikAlani duzeltilmis = teknikOzellikAlaniService.alanGuncelle(hafizeAlani.getId(), guncelReq);
        assertEquals("hafize", duzeltilmis.getAlanAnahtari(), "Slug anahtarı değişmemeli");
        assertEquals("Hafıza", duzeltilmis.getAlanEtiketi(), "Görünen etiket güncellenmeli");

        // 3. Ürün oluşturup bu alanı kullan
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("Test Masaüstü PC");
        urun.setKategori(testKategori);
        urun.setTeknikOzellikler(Map.of("hafize", "256 GB"));
        urun = urunKatalogRepository.save(urun);
        assertEquals("256 GB", urun.getTeknikOzellikler().get("hafize"));

        // 4. Alanı silmeyi/pasife almayı dene
        teknikOzellikAlaniService.alanSil(hafizeAlani.getId());

        // 5. Kontrol et: Ürün verisi kaybolmadı, alan pasife alındı
        UrunKatalog urunKontrol = urunKatalogRepository.findById(urun.getId()).orElseThrow();
        assertEquals("256 GB", urunKontrol.getTeknikOzellikler().get("hafize"), "Ürün teknik özellik verisi bozulmamalı");

        TeknikOzellikAlani pasifAlan = teknikOzellikAlaniRepository.findById(hafizeAlani.getId()).orElseThrow();
        assertFalse(pasifAlan.isAktif(), "Kullanılmış alan soft-delete ile pasife alınmalı");

        // 6. Yeni ürün formlarında (sadeceAktifler=true) alan görünmemeli, yönetimde görünmeli
        List<TeknikOzellikAlani> aktifAlanlar = teknikOzellikAlaniService.alanlariGetir(testKategori.getId(), true);
        assertFalse(aktifAlanlar.stream().anyMatch(a -> a.getAlanAnahtari().equals("hafize")));

        List<TeknikOzellikAlani> tumAlanlar = teknikOzellikAlaniService.alanlariGetir(testKategori.getId(), false);
        assertTrue(tumAlanlar.stream().anyMatch(a -> a.getAlanAnahtari().equals("hafize") && !a.isAktif()));
    }

    @Test
    @DisplayName("Senaryo 3: Personel Yaşam Döngüsü ve Aktif Demirbaş Zimmet Koruması")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void testScenario3_PersonelYasamDongusuVeZimmetKorumasi() throws Exception {
        // 1. Personel oluştur
        PersonelRequest perReq = new PersonelRequest();
        perReq.setAd("Ahmet");
        perReq.setSoyad("Yılmaz");
        perReq.setSicilNo("SICIL-9901");
        perReq.setUnvan("Mühendis");
        perReq.setDepartmanId(testBolum.getId());
        perReq.setTelefon("5551112233");
        perReq.setEposta("ahmet@test.edu.tr");
        Personel personel = personelService.personelEkle(perReq);
        assertTrue(personel.isAktif());

        // 2. Personel düzenle
        PersonelRequest req = new PersonelRequest();
        req.setAd("Ahmet");
        req.setSoyad("Yılmaz");
        req.setSicilNo("SICIL-9901");
        req.setUnvan("Kıdemli Mühendis");
        req.setDepartmanId(testBolum.getId());
        req.setTelefon("5551112233");
        req.setEposta("ahmet@test.edu.tr");
        req.setAktif(true);

        Personel guncelPersonel = personelService.personelGuncelle(personel.getId(), req);
        assertEquals("Kıdemli Mühendis", guncelPersonel.getUnvan());

        // 3. Personele cihaz zimmetle
        UrunKatalog urun = new UrunKatalog();
        urun.setAd("Zimmet Test Monitör");
        urun.setKategori(testKategori);
        urun = urunKatalogRepository.save(urun);

        EnvanterKalemi cihaz = new EnvanterKalemi();
        cihaz.setBarkod("BRK-ACC-001");
        cihaz.setUrunKatalog(urun);
        cihaz.setLokasyon(testBolum);
        cihaz.setDurum(CihazDurumu.KULLANIMDA);
        cihaz.setZimmetliPersonel(personel);
        envanterKalemiRepository.save(cihaz);

        // 4. Üzerinde zimmet varken pasife almayı dene -> Exception fırlatılmalı
        req.setAktif(false);
        assertThrows(RuntimeException.class, () -> {
            personelService.personelGuncelle(personel.getId(), req);
        }, "Üzerinde zimmetli cihaz bulunan personel pasife alınamaz");

        // 5. Cihazı iade al / depoya çek
        cihaz.setDurum(CihazDurumu.DEPODA);
        cihaz.setZimmetliPersonel(null);
        envanterKalemiRepository.save(cihaz);

        // 6. Artık pasife alınabilmeli
        Personel pasifPersonel = personelService.personelGuncelle(personel.getId(), req);
        assertFalse(pasifPersonel.isAktif());

        // 7. Tekrar aktifleştir
        req.setAktif(true);
        Personel aktifPersonel = personelService.personelGuncelle(personel.getId(), req);
        assertTrue(aktifPersonel.isAktif());
    }

    @Test
    @DisplayName("Senaryo 4: Kullanıcı Yönetimi, Giriş Engeli ve Kendini Değiştirememe")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void testScenario4_KullaniciYonetimiVeGuvenlik() throws Exception {
        // 1. Yeni DEPO kullanıcısı oluştur
        SystemUser user = new SystemUser();
        user.setUsername("depo_acceptance_user");
        user.setPassword(passwordEncoder.encode("Password123!"));
        user.setRole("DEPO");
        user.setAktif(true);
        user = systemUserRepository.save(user);
        assertTrue(user.isAktif());

        // 2. Kullanıcıyı pasife al
        SystemUserGuncelleRequest guncelReq = new SystemUserGuncelleRequest();
        guncelReq.setAktif(false);
        SystemUser pasifUser = systemUserService.kullaniciGuncelle(user.getId(), guncelReq);
        assertFalse(pasifUser.isAktif());
        assertFalse(pasifUser.isEnabled(), "isEnabled() false dönmeli");

        // 3. Pasif kullanıcı authenticate olamaz (HTTP 401)
        mockMvc.perform(get("/api/v1/auth/me")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic("depo_acceptance_user", "Password123!")))
                .andExpect(status().isUnauthorized());

        // 4. Kullanıcıyı tekrar aktifleştir
        guncelReq.setAktif(true);
        systemUserService.kullaniciGuncelle(user.getId(), guncelReq);

        // 5. Aktif kullanıcı başarıyla authenticate olabilir (HTTP 200)
        mockMvc.perform(get("/api/v1/auth/me")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic("depo_acceptance_user", "Password123!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("depo_acceptance_user"));

        // 6. Admin'in kendi hesabını pasife alma veya silme girişimi engellenir
        SystemUser adminUser = systemUserRepository.findByUsername("admin").orElseGet(() -> {
            SystemUser a = new SystemUser();
            a.setUsername("admin");
            a.setPassword(passwordEncoder.encode("admin123"));
            a.setRole("ADMIN");
            a.setAktif(true);
            return systemUserRepository.save(a);
        });

        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken("admin", "admin123", java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ADMIN")))
        );

        SystemUserGuncelleRequest selfDeact = new SystemUserGuncelleRequest();
        selfDeact.setAktif(false);
        assertThrows(RuntimeException.class, () -> {
            systemUserService.kullaniciGuncelle(adminUser.getId(), selfDeact);
        }, "Kullanıcı kendi hesabını pasife alamaz");

        assertThrows(RuntimeException.class, () -> {
            systemUserService.kullaniciSil(adminUser.getId());
        }, "Kullanıcı kendi hesabını silemez");
    }

    @Test
    @DisplayName("Senaryo 5: Kategori ve Lokasyon Hiyerarşi Güvenliği")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void testScenario5_KategoriVeLokasyonHiyerarsisi() throws Exception {
        LocationRequest fakReq = new LocationRequest();
        fakReq.setName(testFakulte.getName());
        fakReq.setPath(testFakulte.getPath());
        fakReq.setDescription("Fakülte");
        fakReq.setAktif(false);

        LocationRequest bolReq = new LocationRequest();
        bolReq.setName(testBolum.getName());
        bolReq.setPath(testBolum.getPath());
        bolReq.setDescription("Bölüm");
        bolReq.setAktif(false);

        // 1. Aktif child varken parent pasife alınamaz
        assertThrows(RuntimeException.class, () -> {
            locationService.lokasyonGuncelle(testFakulte.getId(), fakReq);
        }, "Aktif alt birimi olan lokasyon pasife alınamaz");

        // 2. Child pasife alınır
        locationService.lokasyonGuncelle(testBolum.getId(), bolReq);

        // 3. Child pasifken parent pasife alınabilir
        Location pasifFakulte = locationService.lokasyonGuncelle(testFakulte.getId(), fakReq);
        assertFalse(pasifFakulte.isAktif());

        // 4. Parent pasifken child aktifleştirilemez
        bolReq.setAktif(true);
        assertThrows(RuntimeException.class, () -> {
            locationService.lokasyonGuncelle(testBolum.getId(), bolReq);
        }, "Pasif üst lokasyona bağlı alt lokasyon aktifleştirilemez");

        // 5. Önce parent aktifleştirilir, sonra child aktifleştirilir
        fakReq.setAktif(true);
        locationService.lokasyonGuncelle(testFakulte.getId(), fakReq);
        Location aktifBolum = locationService.lokasyonGuncelle(testBolum.getId(), bolReq);
        assertTrue(aktifBolum.isAktif());
    }

    @Test
    @DisplayName("Senaryo 6: Pasif Master Data Filtreleme ve Geçmiş Veri Korunması")
    @WithMockUser(username = "admin", authorities = {"ADMIN"})
    void testScenario6_PasifMasterDataVeGecmisVeriKorunmasi() throws Exception {
        // 1. Lokasyon pasife al
        LocationRequest bolReq = new LocationRequest();
        bolReq.setName(testBolum.getName());
        bolReq.setPath(testBolum.getPath());
        bolReq.setDescription("Bölüm");
        bolReq.setAktif(false);
        locationService.lokasyonGuncelle(testBolum.getId(), bolReq);

        // 2. Operasyonel endpoint (sadeceAktifler=true) pasif lokasyonu içermez
        List<Location> aktifLokasyonlar = locationService.tumLokasyonlariGetir(true);
        assertFalse(aktifLokasyonlar.stream().anyMatch(l -> l.getId().equals(testBolum.getId())));

        // 3. Yönetim endpoint'i (sadeceAktifler=false) pasif lokasyonu içerir
        List<Location> tumLokasyonlar = locationService.tumLokasyonlariGetir(false);
        assertTrue(tumLokasyonlar.stream().anyMatch(l -> l.getId().equals(testBolum.getId()) && !l.isAktif()));
    }

    @Test
    @DisplayName("Senaryo 7: RBAC Yetkilendirme Kontrolü (DEPO 403 vs ADMIN 200)")
    void testScenario7_YetkiKontroluRbac() throws Exception {
        // DEPO rolü ile master data yazma girişimleri 403 almalı
        CategoryRequest catReq = new CategoryRequest();
        catReq.setName("Depo Izinsiz Kategori");
        catReq.setPath("depo_izinsiz");
        catReq.setTip("IZLENEBILIR_CIHAZ");

        mockMvc.perform(post("/api/v1/kategori/ekle")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("depo_user").authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("DEPO")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(catReq)))
                .andExpect(status().isForbidden());

        // ADMIN rolü ile aynı işlem 200/201 almalı
        mockMvc.perform(post("/api/v1/kategori/ekle")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("admin_user").authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(catReq)))
                .andExpect(status().isOk());
    }
}
