package com.erciyes.depotakipbackend;

import com.erciyes.depotakipbackend.dto.*;
import com.erciyes.depotakipbackend.entity.*;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
public class ClaudeFindingsAcceptanceTest {

    @Autowired private EnvanterKalemiService envanterKalemiService;
    @Autowired private EnvanterHareketiService envanterHareketiService;
    @Autowired private UrunKatalogService urunKatalogService;
    @Autowired private CategoryService categoryService;
    @Autowired private LocationService locationService;
    @Autowired private PersonelService personelService;
    @Autowired private SystemUserService systemUserService;
    @Autowired private ListeDegeriService listeDegeriService;
    @Autowired private ServisKaydiRepository servisKaydiRepository;
    @Autowired private EnvanterKalemiRepository envanterKalemiRepository;
    @Autowired private EnvanterHareketiRepository envanterHareketiRepository;
    @Autowired private SystemUserRepository systemUserRepository;

    private SystemUser adminUser;
    private SystemUser depoUser;
    private Location anaDepo;
    private Location muhendislikFakultesi;
    private Category laptopKategori;
    private UrunKatalog thinkpadKatalog;
    private Personel ahmetPersonel;

    @BeforeEach
    void setUp() {
        adminUser = systemUserRepository.findByUsername("admin").orElseGet(() -> {
            SystemUser u = new SystemUser();
            u.setUsername("admin");
            u.setPassword("hashed");
            u.setRole("ADMIN");
            u.setAktif(true);
            return systemUserRepository.save(u);
        });

        depoUser = systemUserRepository.findByUsername("depo_user").orElseGet(() -> {
            SystemUser u = new SystemUser();
            u.setUsername("depo_user");
            u.setPassword("hashed");
            u.setRole("DEPO");
            u.setAktif(true);
            return systemUserRepository.save(u);
        });

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("admin", null, List.of(new SimpleGrantedAuthority("ADMIN")))
        );

        LocationRequest locReq1 = new LocationRequest();
        locReq1.setName("CF Ana Depo");
        locReq1.setPath("cf_ana_depo");
        anaDepo = locationService.lokasyonEkle(locReq1);

        LocationRequest locReq2 = new LocationRequest();
        locReq2.setName("CF Mühendislik");
        locReq2.setPath("cf_muhendislik");
        muhendislikFakultesi = locationService.lokasyonEkle(locReq2);

        CategoryRequest catReq = new CategoryRequest();
        catReq.setName("CF Dizüstü Bilgisayar");
        catReq.setPath("cf_dizustu_bilgisayar");
        catReq.setTip("DEMIRBAS");
        laptopKategori = categoryService.kategoriEkle(catReq);

        UrunKatalogRequest katReq = new UrunKatalogRequest();
        katReq.setAd("CF ThinkPad T14");
        katReq.setMarka("Lenovo");
        katReq.setModel("T14 Gen 4");
        katReq.setKategoriId(laptopKategori.getId());
        katReq.setTeknikOzellikler(Map.of("ram", "16 GB"));
        thinkpadKatalog = urunKatalogService.katalogEkle(katReq);

        PersonelRequest perReq = new PersonelRequest();
        perReq.setAd("Ahmet");
        perReq.setSoyad("Yılmaz");
        perReq.setSicilNo("PER-CF-7001");
        perReq.setDepartmanId(muhendislikFakultesi.getId());
        ahmetPersonel = personelService.personelEkle(perReq);
    }

    @Test
    @DisplayName("P0 - 1) Servis geçmişi olan demirbaş güvenli şekilde korur ve silinmesini engeller")
    void testDemirbasSilmeGecmisKorumasi() {
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod("BAR-P0-001");
        cihazReq.setSeriNo("SN-P0-001");
        cihazReq.setTasinirKayitNo("TKN-P0-001");
        cihazReq.setUrunKatalogId(thinkpadKatalog.getId());
        cihazReq.setLokasyonId(anaDepo.getId());
        cihazReq.setKondisyon("Sıfır Alınmış");
        EnvanterKalemi cihaz = envanterKalemiService.cihazEkle(cihazReq);

        // Servis kaydı oluştur
        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod("BAR-P0-001");
        servisReq.setMevcutDurum("KULLANIMDA");
        servisReq.setPersonelId(ahmetPersonel.getId());
        servisReq.setBirimId(muhendislikFakultesi.getId());
        envanterHareketiService.servisKaydiOlustur(servisReq);

        // Cihaz üzerinde artık servis kaydı ve hareket vardır
        assertTrue(servisKaydiRepository.existsByEnvanterKalemiId(cihaz.getId()));

        // Silme çağrısı geçmişi yok etmeye kalkışmaz, güvenle reddeder
        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            envanterKalemiService.cihazSil(cihaz.getId(), true);
        });
        assertTrue(ex.getMessage().contains("geçmiş servis veya hareket kaydı bulunmaktadır"));

        // Geçmiş kayıtlar aynen durmaktadır
        assertTrue(envanterKalemiRepository.existsById(cihaz.getId()));
        assertTrue(servisKaydiRepository.existsByEnvanterKalemiId(cihaz.getId()));
    }

    @Test
    @DisplayName("P0 - 2) İade olayında ServisKaydi personelSnapshot boş olmalı (kullanıcı hâlâ zimmetli sanılmamalı)")
    void testIadeSonrasiPersonelSnapshotNullOlmali() {
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod("BAR-P0-002");
        cihazReq.setSeriNo("SN-P0-002");
        cihazReq.setTasinirKayitNo("TKN-P0-002");
        cihazReq.setUrunKatalogId(thinkpadKatalog.getId());
        cihazReq.setLokasyonId(anaDepo.getId());
        cihazReq.setKondisyon("Sıfır Alınmış");
        envanterKalemiService.cihazEkle(cihazReq);

        // 1. Adım: Ahmet Yılmaz'a zimmetle
        ServisKaydiRequest zimmetReq = new ServisKaydiRequest();
        zimmetReq.setBarkod("BAR-P0-002");
        zimmetReq.setMevcutDurum("KULLANIMDA");
        zimmetReq.setPersonelId(ahmetPersonel.getId());
        zimmetReq.setBirimId(muhendislikFakultesi.getId());
        envanterHareketiService.servisKaydiOlustur(zimmetReq);

        // 2. Adım: İade et (DEPODA)
        ServisKaydiRequest iadeReq = new ServisKaydiRequest();
        iadeReq.setBarkod("BAR-P0-002");
        iadeReq.setMevcutDurum("DEPODA");
        iadeReq.setBirimId(anaDepo.getId());
        EnvanterHareketi iadeHareketi = envanterHareketiService.servisKaydiOlustur(iadeReq);
        ServisKaydi iadeKaydi = iadeHareketi.getServisKaydi();

        // İade servis kaydında personel snapshot null olmalıdır
        assertNull(iadeKaydi.getPersonel(), "İade sonrası hedef personel null olmalı");
        assertNull(iadeKaydi.getPersonelAdiSnapshot(), "İade raporunda önceki personel hâlâ zimmetli gibi görünmemeli");
        assertEquals(CihazDurumu.DEPODA, iadeKaydi.getDurumSonrasi());

        // Cihazın kendi zimmeti de kalkmıştır
        EnvanterKalemi guncelCihaz = envanterKalemiRepository.findByBarkod("BAR-P0-002").orElseThrow();
        assertEquals(CihazDurumu.DEPODA, guncelCihaz.getDurum());
        assertNull(guncelCihaz.getZimmetliPersonel());
    }

    @Test
    @DisplayName("P0 - 3) Hurda -> Depoda -> Kullanımda geçişlerinde fiziksel nitelik (durumDegeri) kalıcı bozulmaz")
    void testDurumVeNitelikAyriligi() {
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod("BAR-P0-003");
        cihazReq.setSeriNo("SN-P0-003");
        cihazReq.setTasinirKayitNo("TKN-P0-003");
        cihazReq.setUrunKatalogId(thinkpadKatalog.getId());
        cihazReq.setLokasyonId(anaDepo.getId());
        cihazReq.setKondisyon("Sıfır Alınmış");
        EnvanterKalemi cihaz = envanterKalemiService.cihazEkle(cihazReq);

        assertEquals("Sıfır Alınmış", cihaz.getKondisyon());

        // Hurdaya çıkar
        ServisKaydiRequest hurdaReq = new ServisKaydiRequest();
        hurdaReq.setBarkod("BAR-P0-003");
        hurdaReq.setMevcutDurum("HURDA");
        envanterHareketiService.servisKaydiOlustur(hurdaReq);

        // Geri Depoya al
        ServisKaydiRequest depodaReq = new ServisKaydiRequest();
        depodaReq.setBarkod("BAR-P0-003");
        depodaReq.setMevcutDurum("DEPODA");
        depodaReq.setBirimId(anaDepo.getId());
        envanterHareketiService.servisKaydiOlustur(depodaReq);

        // Kullanıma ver
        ServisKaydiRequest zimmetReq = new ServisKaydiRequest();
        zimmetReq.setBarkod("BAR-P0-003");
        zimmetReq.setMevcutDurum("KULLANIMDA");
        zimmetReq.setPersonelId(ahmetPersonel.getId());
        zimmetReq.setBirimId(muhendislikFakultesi.getId());
        envanterHareketiService.servisKaydiOlustur(zimmetReq);

        EnvanterKalemi sonuc = envanterKalemiRepository.findByBarkod("BAR-P0-003").orElseThrow();
        assertEquals(CihazDurumu.KULLANIMDA, sonuc.getDurum());
        assertEquals("Sıfır Alınmış", sonuc.getKondisyon(), "Cihazın niteliği Hurda olarak kilitli kalmamalı");
    }

    @Test
    @DisplayName("P1 - 5) Pasife alınmış master data yeni operasyonlarda seçildiğinde backend 400 ile reddeder")
    void testPasifMasterDataOperasyonEngeli() {
        // Lokasyonu pasife al
        LocationRequest locGuncelle = new LocationRequest();
        locGuncelle.setName(muhendislikFakultesi.getName());
        locGuncelle.setPath(muhendislikFakultesi.getPath());
        locGuncelle.setAktif(false);
        locationService.lokasyonGuncelle(muhendislikFakultesi.getId(), locGuncelle);

        // Pasif lokasyon ile servis kaydı denemesi reddedilmeli
        YeniCihazRequest cihazReq = new YeniCihazRequest();
        cihazReq.setBarkod("BAR-P1-005");
        cihazReq.setSeriNo("SN-P1-005");
        cihazReq.setTasinirKayitNo("TKN-P1-005");
        cihazReq.setUrunKatalogId(thinkpadKatalog.getId());
        cihazReq.setLokasyonId(anaDepo.getId());
        cihazReq.setKondisyon("Sıfır Alınmış");
        envanterKalemiService.cihazEkle(cihazReq);

        ServisKaydiRequest servisReq = new ServisKaydiRequest();
        servisReq.setBarkod("BAR-P1-005");
        servisReq.setBirimId(muhendislikFakultesi.getId());
        servisReq.setMevcutDurum("DEPODA");

        IllegalStateException locEx = assertThrows(IllegalStateException.class, () -> {
            envanterHareketiService.servisKaydiOlustur(servisReq);
        });
        assertTrue(locEx.getMessage().contains("pasif"));

        // Personeli pasife al
        PersonelRequest perGuncelle = new PersonelRequest();
        perGuncelle.setAd(ahmetPersonel.getAd());
        perGuncelle.setSoyad(ahmetPersonel.getSoyad());
        perGuncelle.setSicilNo(ahmetPersonel.getSicilNo());
        perGuncelle.setDepartmanId(anaDepo.getId());
        perGuncelle.setAktif(false);
        personelService.personelGuncelle(ahmetPersonel.getId(), perGuncelle);

        // Pasif personele zimmet denemesi reddedilmeli
        ServisKaydiRequest zimmetReq = new ServisKaydiRequest();
        zimmetReq.setBarkod("BAR-P1-005");
        zimmetReq.setBirimId(anaDepo.getId());
        zimmetReq.setMevcutDurum("KULLANIMDA");
        zimmetReq.setPersonelId(ahmetPersonel.getId());

        IllegalStateException perEx = assertThrows(IllegalStateException.class, () -> {
            envanterHareketiService.servisKaydiOlustur(zimmetReq);
        });
        assertTrue(perEx.getMessage().contains("pasif"));
    }

    @Test
    @DisplayName("P2 - 7) Liste değerleri kullanıcının girdiği yazım biçimini (casing) korur, duplicate kontrolü case-insensitive çalışır")
    void testListeDegeriCasingVeDuplicateKontrolu() {
        ListeDegeri ld1 = listeDegeriService.degerEkle("YAPILAN_ISLEM", "CF Ekran Değişti");
        assertEquals("CF Ekran Değişti", ld1.getDeger(), "Kullanıcının girdiği casing korunmalı (otomatik büyük harfe zorlanmamalı)");

        // Case-insensitive duplicate denemesi engellenmeli
        IllegalStateException dupEx = assertThrows(IllegalStateException.class, () -> {
            listeDegeriService.degerEkle("YAPILAN_ISLEM", "cf ekran değişti");
        });
        assertTrue(dupEx.getMessage().contains("zaten mevcut"));
    }

    @Test
    @DisplayName("P2 - 8) Geçersiz role (örn: SUPERUSER, HACKER) kullanıcı oluşturma ve güncellemede reddedilir")
    void testGecersizRolEngeli() {
        SystemUserRequest invalidUser = new SystemUserRequest();
        invalidUser.setUsername("hacker_user");
        invalidUser.setPassword("password123");
        invalidUser.setRole("SUPERUSER");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> {
            systemUserService.kullaniciOlustur(invalidUser);
        });
        assertTrue(ex.getMessage().contains("Geçersiz rol"));

        // Güncellemede de geçersiz rol reddedilmeli
        SystemUserGuncelleRequest guncelle = new SystemUserGuncelleRequest();
        guncelle.setRole("ROOT");

        IllegalArgumentException ex2 = assertThrows(IllegalArgumentException.class, () -> {
            systemUserService.kullaniciGuncelle(depoUser.getId(), guncelle);
        });
        assertTrue(ex2.getMessage().contains("Geçersiz rol"));
    }

    @Test
    @DisplayName("P2 - 9) Master data delete / deactivate tutarlılığı: kullanımda ise force=false silmeyi reddeder, force=true güvenli pasife alır")
    void testMasterDataDeleteTutarliligi() {
        // 1) Kategori kontrolü: ürün bağlıyken force=false reddeder
        IllegalStateException katEx = assertThrows(IllegalStateException.class, () -> {
            categoryService.kategoriSil(laptopKategori.getId(), false);
        });
        assertTrue(katEx.getMessage().contains("silinemez"));

        // force=true verildiğinde ise geçmiş veriyi yok etmeyip güvenle pasife alır
        categoryService.kategoriSil(laptopKategori.getId(), true);
        Category katGuncel = categoryService.tumKategorileriGetir(false).stream()
                .filter(k -> k.getId().equals(laptopKategori.getId()))
                .findFirst().orElseThrow();
        assertFalse(katGuncel.isAktif(), "Bağlı verisi olan kategori force delete ile fiziksel silinmeyip pasife alınmalı");

        // 2) Lokasyon kontrolü: personel bağlıyken force=false reddeder
        IllegalStateException locEx = assertThrows(IllegalStateException.class, () -> {
            locationService.lokasyonSil(muhendislikFakultesi.getId(), false);
        });
        assertTrue(locEx.getMessage().contains("silinemez"));

        // force=true ile güvenli pasife alma
        locationService.lokasyonSil(muhendislikFakultesi.getId(), true);
        Location locGuncel = locationService.tumLokasyonlariGetir(false).stream()
                .filter(l -> l.getId().equals(muhendislikFakultesi.getId()))
                .findFirst().orElseThrow();
        assertFalse(locGuncel.isAktif(), "Bağlı verisi olan lokasyon force delete ile fiziksel silinmeyip pasife alınmalı");
    }
}
