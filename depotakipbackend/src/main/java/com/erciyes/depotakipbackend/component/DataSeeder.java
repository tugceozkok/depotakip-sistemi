package com.erciyes.depotakipbackend.component;

import com.erciyes.depotakipbackend.entity.Category;
import com.erciyes.depotakipbackend.entity.ListeDegeri;
import com.erciyes.depotakipbackend.entity.SystemUser;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import com.erciyes.depotakipbackend.repository.CategoryRepository;
import com.erciyes.depotakipbackend.repository.ListeDegeriRepository;
import com.erciyes.depotakipbackend.repository.SystemUserRepository;
import com.erciyes.depotakipbackend.repository.UrunKatalogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UrunKatalogRepository urunKatalogRepository;
    private final SystemUserRepository systemUserRepository;
    private final ListeDegeriRepository listeDegeriRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${admin.initial-password:${ADMIN_INITIAL_PASSWORD:}}")
    private String adminInitialPassword;

    @Override
    public void run(String... args) {

        // 1. Sistemin ilk kurucu ADMIN kullanıcısını oluştur — sadece DB tamamen boşsa
        if (systemUserRepository.count() == 0) {
            if (adminInitialPassword == null || adminInitialPassword.trim().isEmpty()) {
                throw new IllegalStateException(
                        "Kritik Güvenlik Hatası: Sistemde kurucu ADMIN kullanıcısı bulunmuyor ve " +
                        "'admin.initial-password' (veya ADMIN_INITIAL_PASSWORD ortam değişkeni) tanımlanmamış. " +
                        "Uygulamanın güvensiz varsayılan şifreyle başlaması engellendi."
                );
            }
            SystemUser admin = new SystemUser();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode(adminInitialPassword.trim()));
            admin.setRole("ADMIN");
            systemUserRepository.save(admin);
            System.out.println("Sistemin ilk kurucu ADMIN kullanıcısı başarıyla oluşturuldu.");
        }

        // 2. Kategori ve Ürün örnek verilerini oluştur
        if (categoryRepository.count() == 0) {
            Category kategori = new Category();
            kategori.setName("Geliştirme Kartları");
            kategori.setPath("elektronik.kartlar"); // ltree formatına uygun hiyerarşik yol
            kategori.setDescription("Arduino, Raspberry Pi vb.");
            categoryRepository.save(kategori);

            UrunKatalog urun = new UrunKatalog();
            urun.setAd("Arduino Uno R3");
            urun.setMarka("Arduino");
            urun.setModel("Uno R3");
            urun.setKategori(kategori);

            // JSONB alanına örnek teknik özellikler ekliyoruz
            urun.setTeknikOzellikler(Map.of(
                    "mikrodenetleyici", "ATmega328P",
                    "calisma_gerilimi", "5V",
                    "baglanti", "USB Type-B"
            ));
            urunKatalogRepository.save(urun);

            System.out.println("TEST VERİLERİ VERİTABANINA BAŞARIYLA EKLENDİ!");
        }

        // 3. Esnek liste (lookup) sisteminin başlangıç değerlerini seed et — sadece tablo boşsa
        if (listeDegeriRepository.count() == 0) {
            seedListeDegerleri();
            System.out.println("LİSTE DEĞERLERİ (Durum, Bakım Türü, Yapılan İşlemler, teknik özellikler) SEED EDİLDİ!");
        }
    }

    private int siraSayaci;

    private void seedListe(String anahtar, String... degerler) {
        siraSayaci = 0;
        for (String deger : degerler) {
            ListeDegeri ld = new ListeDegeri();
            ld.setListeAnahtari(anahtar);
            ld.setDeger(deger);
            ld.setSiraNo(siraSayaci++);
            listeDegeriRepository.save(ld);
        }
    }

    // Kategori adından kategoriId'yi bulup "{kategoriId}:{alanAnahtari}" biçiminde anahtar oluşturur.
    // Kategori bulunamazsa (örn. henüz kategori seed edilmemişse) sessizce atlanır.
    private void seedTeknikOzellik(String kategoriAdi, String alanAnahtari, String... degerler) {
        categoryRepository.findByName(kategoriAdi).ifPresent(kategori ->
                seedListe(kategori.getId() + ":" + alanAnahtari, degerler));
    }

    private void seedListeDegerleri() {
        // --- Genel listeler ---
        seedListe("DURUM", "Sıfır Alınmış", "2. El", "Hurda");
        seedListe("BAKIM_TURU", "Yazılım Güncelleme", "Format Atıldı", "Donanım Değişimi", "Temizlik / Bakım", "Arıza Onarımı", "Diğer");
        seedListe("YAPILAN_ISLEM", "Güncelleme", "Arıza Tespiti", "Format Atıldı", "Donanım Değişimi", "Yazılım Kurulumu", "Temizlik", "Konfigürasyon", "Veri Aktarımı", "Diğer");

        // --- Teknik özellik seçenekleri (teknikOzellikSemasi.ts ile birebir) ---
        String[] ramKapasite = {"4GB", "8GB", "16GB", "32GB", "64GB"};
        String[] kapasite = {"128GB", "256GB", "512GB", "1TB", "2TB", "4TB"};
        String[] kabloUzunluk = {"0.5m", "1m", "1.5m", "2m", "3m", "5m", "10m"};

        for (String kat : new String[]{"Masaüstü Bilgisayar", "Dizüstü Bilgisayar", "All-in-One Bilgisayar"}) {
            seedTeknikOzellik(kat, "ram", ramKapasite);
            seedTeknikOzellik(kat, "depolama_tipi", "HDD", "SSD", "Hibrit (HDD+SSD)");
            seedTeknikOzellik(kat, "depolama_kapasitesi", kapasite);
            seedTeknikOzellik(kat, "isletim_sistemi", "Windows 10", "Windows 11", "Linux", "macOS", "Yok");
        }

        seedTeknikOzellik("Sunucu", "ram", "16GB", "32GB", "64GB", "128GB", "256GB");
        seedTeknikOzellik("Sunucu", "depolama_tipi", "HDD", "SSD", "NVMe", "SAN Bağlantılı");
        seedTeknikOzellik("Sunucu", "raid", "RAID 0", "RAID 1", "RAID 5", "RAID 6", "RAID 10", "Yok");
        seedTeknikOzellik("Sunucu", "guc_kaynagi_sayisi", "Tekli", "Redundant (Çiftli)");

        seedTeknikOzellik("Monitör", "ekran_boyutu", "19\"", "21.5\"", "24\"", "27\"", "32\"", "34\" Ultrawide");
        seedTeknikOzellik("Monitör", "cozunurluk", "1366x768 (HD)", "1920x1080 (Full HD)", "2560x1440 (2K)", "3840x2160 (4K)");
        seedTeknikOzellik("Monitör", "panel_tipi", "IPS", "TN", "VA");

        seedTeknikOzellik("Yazıcı", "yazdirma_turu", "Lazer", "Mürekkep Püskürtmeli", "Termal");
        seedTeknikOzellik("Yazıcı", "renk", "Siyah-Beyaz", "Renkli");
        seedTeknikOzellik("Yazıcı", "baglanti", "USB", "Ethernet", "Wi-Fi", "USB + Ethernet");

        seedTeknikOzellik("Tarayıcı", "tarama_turu", "Düz Yatak", "Otomatik Belge Besleyici", "Elde Taşınır");
        seedTeknikOzellik("Tarayıcı", "baglanti", "USB", "Wi-Fi");

        seedTeknikOzellik("Switch", "port_sayisi", "8", "16", "24", "48");
        seedTeknikOzellik("Switch", "hiz", "100 Mbps", "1 Gbps", "10 Gbps");
        seedTeknikOzellik("Switch", "yonetilebilir_mi", "Evet", "Hayır");

        seedTeknikOzellik("Router", "port_sayisi", "4", "8");
        seedTeknikOzellik("Router", "wifi_standardi", "Wi-Fi 4", "Wi-Fi 5", "Wi-Fi 6", "Wi-Fi 6E");

        seedTeknikOzellik("Access Point", "wifi_standardi", "Wi-Fi 4", "Wi-Fi 5", "Wi-Fi 6", "Wi-Fi 6E");
        seedTeknikOzellik("Access Point", "frekans", "2.4 GHz", "5 GHz", "2.4 + 5 GHz (Dual Band)");

        seedTeknikOzellik("NAS Depolama Ünitesi", "bay_sayisi", "2", "4", "6", "8");
        seedTeknikOzellik("NAS Depolama Ünitesi", "raid_destegi", "RAID 0", "RAID 1", "RAID 5", "RAID 6", "RAID 10", "Yok");

        seedTeknikOzellik("Tablet", "ekran_boyutu", "8\"", "10\"", "11\"", "12.9\"");
        seedTeknikOzellik("Tablet", "depolama", "32GB", "64GB", "128GB", "256GB");
        seedTeknikOzellik("Tablet", "baglanti", "Yalnızca Wi-Fi", "Wi-Fi + Hücresel");

        seedTeknikOzellik("Projeksiyon Cihazı", "parlaklik", "2000-3000 Lümen", "3000-4000 Lümen", "4000+ Lümen");
        seedTeknikOzellik("Projeksiyon Cihazı", "cozunurluk", "HD", "Full HD", "4K");

        seedTeknikOzellik("Klavye", "baglanti_tipi", "USB", "PS/2", "Kablosuz");
        seedTeknikOzellik("Klavye", "duzen", "Q Klavye", "F Klavye");

        seedTeknikOzellik("Mouse", "baglanti_tipi", "USB", "Kablosuz", "Bluetooth");

        seedTeknikOzellik("RAM", "kapasite", ramKapasite);
        seedTeknikOzellik("RAM", "tip", "DDR3", "DDR4", "DDR5");

        seedTeknikOzellik("SSD/Depolama", "kapasite", kapasite);
        seedTeknikOzellik("SSD/Depolama", "arayuz", "SATA", "NVMe", "M.2 SATA", "M.2 NVMe");

        seedTeknikOzellik("Ekran Kartı", "bellek", "2GB", "4GB", "6GB", "8GB", "12GB", "16GB", "24GB");

        seedTeknikOzellik("Güç Kaynağı", "guc", "450W", "550W", "650W", "750W", "850W", "1000W+");
        seedTeknikOzellik("Güç Kaynağı", "sertifika", "80+ White", "80+ Bronze", "80+ Silver", "80+ Gold", "80+ Platinum", "80+ Titanium", "Yok");

        seedTeknikOzellik("İşlemci (CPU)", "cekirdek_sayisi", "2", "4", "6", "8", "12", "16");
        seedTeknikOzellik("İşlemci (CPU)", "soket_tipi", "LGA1200", "LGA1700", "AM4", "AM5");

        for (String kat : new String[]{"HDMI Kablo", "USB Kablo", "Ağ (Ethernet) Kablosu", "Güç Kablosu", "VGA Kablo", "DisplayPort Kablo"}) {
            seedTeknikOzellik(kat, "uzunluk", kabloUzunluk);
        }

        seedTeknikOzellik("Toner", "renk", "Siyah", "Cyan", "Magenta", "Sarı");
        seedTeknikOzellik("Mürekkep Kartuşu", "renk", "Siyah", "Cyan", "Magenta", "Sarı", "Renkli (Kombine)");
        seedTeknikOzellik("Yazıcı Kağıdı", "boyut", "A4", "A3", "A5", "Etiket");
        seedTeknikOzellik("Yazıcı Kağıdı", "gramaj", "70gr", "80gr", "90gr", "100gr+");

        seedTeknikOzellik("Pil/Batarya", "tip", "AA", "AAA", "9V", "CMOS (Düğme Pil)", "Diğer");
        seedTeknikOzellik("Temizlik Malzemesi", "tur", "Ekran Temizleyici", "Klavye Spreyi", "Alkollü Mendil", "Toz Alma Spreyi");

        seedTeknikOzellik("Görüntü Çevirici", "tur", "HDMI - VGA", "VGA - HDMI", "USB-C - HDMI", "DisplayPort - HDMI", "Diğer");
        seedTeknikOzellik("Şarj Adaptörü", "guc", "18W", "30W", "45W", "65W", "90W", "120W+");
        seedTeknikOzellik("Şarj Adaptörü", "uc_tipi", "USB-C", "Magsafe", "Yuvarlak Uç (Laptop)", "Diğer");
        seedTeknikOzellik("Priz/Multipriz", "giris_sayisi", "2", "3", "4", "6", "8+");
        seedTeknikOzellik("Priz/Multipriz", "kablo_uzunlugu", kabloUzunluk);

        seedTeknikOzellik("Webcam", "cozunurluk", "720p (HD)", "1080p (Full HD)", "4K");
        seedTeknikOzellik("Kulaklık/Hoparlör", "tur", "Kulaklık", "Kulaklık (Mikrofonlu)", "Hoparlör");
        seedTeknikOzellik("Kulaklık/Hoparlör", "baglanti", "Kablolu (3.5mm)", "USB", "Bluetooth");
        seedTeknikOzellik("Barkod Okuyucu", "baglanti", "USB (Kablolu)", "Kablosuz");
        seedTeknikOzellik("UPS", "guc", "650VA", "850VA", "1000VA", "1500VA", "2000VA+");
        seedTeknikOzellik("Modem", "baglanti_tipi", "ADSL/VDSL", "Fiber", "4G/5G");
        seedTeknikOzellik("IP Telefon", "ekran", "Var", "Yok");
    }
}