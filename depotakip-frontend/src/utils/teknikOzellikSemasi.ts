// Ürün Kataloğu formunda, seçilen kategoriye göre hangi teknik özellik
// alanlarının isimli/yapılandırılmış olarak gösterileceğini belirler.
// Amaç: "RAM" yerine kimi zaman "Ram" yazılması gibi tutarsızlıkları önlemek,
// ve mümkün olan her yerde serbest metin yerine sabit seçenekli alan kullanarak
// hem elle girilen veriyi azaltmak hem de stok/filtreleme tutarlılığını artırmak.
// Şablonda olmayan kategoriler için hiç alan gösterilmez —
// sadece formdaki serbest "özellik ekle" seçeneği kullanılabilir.
// Sarf malzeme kategorilerinde de (stok adedinin yanında) aynı şablon kullanılır.

export interface OzellikAlanTanimi {
    key: string;
    label: string;
    placeholder?: string;
    // 'secim' ise serbest metin yerine sabit seçenekli bir dropdown gösterilir (bkz. secenekler)
    tip?: 'metin' | 'secim';
    secenekler?: string[];
    // true ise bu alanın değeri otomatik ürün adına dahil edilir (bkz. utils/otomatikUrunAdi.ts).
    // Sadece kategorinin en ayırt edici 1-2 alanında kullanılır.
    isimdeGoster?: boolean;
}

const KAPASITE_SECENEKLERI = ['128GB', '256GB', '512GB', '1TB', '2TB', '4TB'];
const RAM_KAPASITE_SECENEKLERI = ['4GB', '8GB', '16GB', '32GB', '64GB'];
const KABLO_UZUNLUK_SECENEKLERI = ['0.5m', '1m', '1.5m', '2m', '3m', '5m', '10m'];
const KABLO_SABLONU: OzellikAlanTanimi[] = [
    { key: 'uzunluk', label: 'Uzunluk', tip: 'secim', secenekler: KABLO_UZUNLUK_SECENEKLERI, isimdeGoster: true },
];

const CPU_MODEL_SECENEKLERI = [
    'Intel Core i3-10100', 'Intel Core i5-10400', 'Intel Core i5-12400', 'Intel Core i5-13400',
    'Intel Core i7-11700', 'Intel Core i7-12700', 'Intel Core i9-13900',
    'Intel Celeron G5905', 'Intel Pentium Gold',
    'AMD Ryzen 5 5600G', 'AMD Ryzen 7 5700G', 'AMD Ryzen 9 5900X',
];
const SUNUCU_CPU_SECENEKLERI = [
    'Intel Xeon Silver 4210', 'Intel Xeon Silver 4310', 'Intel Xeon Gold 5218', 'Intel Xeon Gold 6338',
    'AMD EPYC 7302', 'AMD EPYC 7443',
];
const CPU_FREKANS_SECENEKLERI = [
    '1.8 GHz', '2.0 GHz', '2.4 GHz', '2.6 GHz', '2.8 GHz', '3.0 GHz', '3.2 GHz', '3.4 GHz',
    '3.5 GHz', '3.6 GHz', '3.8 GHz', '4.0 GHz', '4.2 GHz', '4.5 GHz', '5.0 GHz',
];
const RAM_HIZ_SECENEKLERI = ['2133MHz', '2400MHz', '2666MHz', '3200MHz', '3600MHz', '4800MHz', '5600MHz', '6000MHz'];
const GPU_MODEL_SECENEKLERI = [
    'GTX 1650', 'GTX 1660', 'RTX 3050', 'RTX 3060', 'RTX 3060 Ti', 'RTX 3070', 'RTX 4060', 'RTX 4070',
    'Radeon RX 6600', 'Intel UHD Graphics (Entegre)',
];

const MASAUSTU_DIZUSTU_SABLONU: OzellikAlanTanimi[] = [
    { key: 'cpu', label: 'İşlemci', tip: 'secim', secenekler: CPU_MODEL_SECENEKLERI },
    { key: 'ram', label: 'RAM', tip: 'secim', secenekler: RAM_KAPASITE_SECENEKLERI, isimdeGoster: true },
    { key: 'depolama_tipi', label: 'Depolama Tipi', tip: 'secim', secenekler: ['HDD', 'SSD', 'Hibrit (HDD+SSD)'] },
    { key: 'depolama_kapasitesi', label: 'Depolama Kapasitesi', tip: 'secim', secenekler: KAPASITE_SECENEKLERI, isimdeGoster: true },
    { key: 'isletim_sistemi', label: 'İşletim Sistemi', tip: 'secim', secenekler: ['Windows 10', 'Windows 11', 'Linux', 'macOS', 'Yok'] },
];

export const KATEGORI_OZELLIK_SABLONU: Record<string, OzellikAlanTanimi[]> = {
    'Masaüstü Bilgisayar': MASAUSTU_DIZUSTU_SABLONU,
    'Dizüstü Bilgisayar': MASAUSTU_DIZUSTU_SABLONU,
    'All-in-One Bilgisayar': MASAUSTU_DIZUSTU_SABLONU,

    'Sunucu': [
        { key: 'cpu', label: 'İşlemci', tip: 'secim', secenekler: SUNUCU_CPU_SECENEKLERI },
        { key: 'ram', label: 'RAM', tip: 'secim', secenekler: ['16GB', '32GB', '64GB', '128GB', '256GB'] },
        { key: 'depolama_tipi', label: 'Depolama Tipi', tip: 'secim', secenekler: ['HDD', 'SSD', 'NVMe', 'SAN Bağlantılı'] },
        { key: 'raid', label: 'RAID Yapılandırması', tip: 'secim', secenekler: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6', 'RAID 10', 'Yok'] },
        { key: 'guc_kaynagi_sayisi', label: 'Güç Kaynağı', tip: 'secim', secenekler: ['Tekli', 'Redundant (Çiftli)'] },
    ],

    'Monitör': [
        { key: 'ekran_boyutu', label: 'Ekran Boyutu', tip: 'secim', secenekler: ['19"', '21.5"', '24"', '27"', '32"', '34" Ultrawide'], isimdeGoster: true },
        { key: 'cozunurluk', label: 'Çözünürlük', tip: 'secim', secenekler: ['1366x768 (HD)', '1920x1080 (Full HD)', '2560x1440 (2K)', '3840x2160 (4K)'] },
        { key: 'panel_tipi', label: 'Panel Tipi', tip: 'secim', secenekler: ['IPS', 'TN', 'VA'] },
    ],

    'Yazıcı': [
        { key: 'yazdirma_turu', label: 'Yazdırma Türü', tip: 'secim', secenekler: ['Lazer', 'Mürekkep Püskürtmeli', 'Termal'], isimdeGoster: true },
        { key: 'renk', label: 'Renk', tip: 'secim', secenekler: ['Siyah-Beyaz', 'Renkli'] },
        { key: 'baglanti', label: 'Bağlantı', tip: 'secim', secenekler: ['USB', 'Ethernet', 'Wi-Fi', 'USB + Ethernet'] },
    ],

    'Tarayıcı': [
        { key: 'tarama_turu', label: 'Tarama Türü', tip: 'secim', secenekler: ['Düz Yatak', 'Otomatik Belge Besleyici', 'Elde Taşınır'] },
        { key: 'baglanti', label: 'Bağlantı', tip: 'secim', secenekler: ['USB', 'Wi-Fi'] },
    ],

    'Switch': [
        { key: 'port_sayisi', label: 'Port Sayısı', tip: 'secim', secenekler: ['8', '16', '24', '48'], isimdeGoster: true },
        { key: 'hiz', label: 'Hız', tip: 'secim', secenekler: ['100 Mbps', '1 Gbps', '10 Gbps'] },
        { key: 'yonetilebilir_mi', label: 'Yönetilebilir mi', tip: 'secim', secenekler: ['Evet', 'Hayır'] },
    ],

    'Router': [
        { key: 'port_sayisi', label: 'Port Sayısı', tip: 'secim', secenekler: ['4', '8'] },
        { key: 'wifi_standardi', label: 'Wi-Fi Standardı', tip: 'secim', secenekler: ['Wi-Fi 4', 'Wi-Fi 5', 'Wi-Fi 6', 'Wi-Fi 6E'] },
    ],

    'Access Point': [
        { key: 'wifi_standardi', label: 'Wi-Fi Standardı', tip: 'secim', secenekler: ['Wi-Fi 4', 'Wi-Fi 5', 'Wi-Fi 6', 'Wi-Fi 6E'] },
        { key: 'frekans', label: 'Frekans', tip: 'secim', secenekler: ['2.4 GHz', '5 GHz', '2.4 + 5 GHz (Dual Band)'] },
    ],

    'NAS Depolama Ünitesi': [
        { key: 'bay_sayisi', label: 'Bay Sayısı', tip: 'secim', secenekler: ['2', '4', '6', '8'] },
        { key: 'toplam_kapasite', label: 'Toplam Kapasite', tip: 'secim', secenekler: ['2x2TB', '2x4TB', '4x2TB', '4x4TB', '4x8TB', '8x4TB', '8x8TB'], isimdeGoster: true },
        { key: 'raid_destegi', label: 'RAID Desteği', tip: 'secim', secenekler: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6', 'RAID 10', 'Yok'] },
    ],

    'Tablet': [
        { key: 'ekran_boyutu', label: 'Ekran Boyutu', tip: 'secim', secenekler: ['8"', '10"', '11"', '12.9"'] },
        { key: 'depolama', label: 'Depolama', tip: 'secim', secenekler: ['32GB', '64GB', '128GB', '256GB'] },
        { key: 'baglanti', label: 'Bağlantı', tip: 'secim', secenekler: ['Yalnızca Wi-Fi', 'Wi-Fi + Hücresel'] },
    ],

    'Projeksiyon Cihazı': [
        { key: 'parlaklik', label: 'Parlaklık', tip: 'secim', secenekler: ['2000-3000 Lümen', '3000-4000 Lümen', '4000+ Lümen'] },
        { key: 'cozunurluk', label: 'Çözünürlük', tip: 'secim', secenekler: ['HD', 'Full HD', '4K'] },
    ],

    // Klavye/Mouse barkodsuz demirbaş sayıldığı için Sarf Malzeme davranışını kullanır
    // (merkezi stok adedi) — bkz. kategori.tip.
    'Klavye': [
        { key: 'baglanti_tipi', label: 'Bağlantı Tipi', tip: 'secim', secenekler: ['USB', 'PS/2', 'Kablosuz'], isimdeGoster: true },
        { key: 'duzen', label: 'Klavye Düzeni', tip: 'secim', secenekler: ['Q Klavye', 'F Klavye'], isimdeGoster: true },
    ],

    'Mouse': [
        { key: 'baglanti_tipi', label: 'Bağlantı Tipi', tip: 'secim', secenekler: ['USB', 'Kablosuz', 'Bluetooth'], isimdeGoster: true },
    ],

    // Bileşenler kategorisi altındaki ürünlerin (RAM/SSD/Ekran Kartı/Güç Kaynağı/CPU) kendi teknik özellikleri
    'RAM': [
        { key: 'kapasite', label: 'Kapasite', tip: 'secim', secenekler: RAM_KAPASITE_SECENEKLERI, isimdeGoster: true },
        { key: 'tip', label: 'Tip', tip: 'secim', secenekler: ['DDR3', 'DDR4', 'DDR5'], isimdeGoster: true },
        { key: 'hiz', label: 'Hız', tip: 'secim', secenekler: RAM_HIZ_SECENEKLERI },
    ],
    'SSD/Depolama': [
        { key: 'kapasite', label: 'Kapasite', tip: 'secim', secenekler: KAPASITE_SECENEKLERI, isimdeGoster: true },
        { key: 'arayuz', label: 'Arayüz', tip: 'secim', secenekler: ['SATA', 'NVMe', 'M.2 SATA', 'M.2 NVMe'] },
    ],
    'Ekran Kartı': [
        { key: 'bellek', label: 'Bellek (VRAM)', tip: 'secim', secenekler: ['2GB', '4GB', '6GB', '8GB', '12GB', '16GB', '24GB'], isimdeGoster: true },
        { key: 'model', label: 'Model', tip: 'secim', secenekler: GPU_MODEL_SECENEKLERI },
    ],
    'Güç Kaynağı': [
        { key: 'guc', label: 'Güç (Watt)', tip: 'secim', secenekler: ['450W', '550W', '650W', '750W', '850W', '1000W+'], isimdeGoster: true },
        { key: 'sertifika', label: 'Sertifika', tip: 'secim', secenekler: ['80+ White', '80+ Bronze', '80+ Silver', '80+ Gold', '80+ Platinum', '80+ Titanium', 'Yok'] },
    ],
    'İşlemci (CPU)': [
        { key: 'cekirdek_sayisi', label: 'Çekirdek Sayısı', tip: 'secim', secenekler: ['2', '4', '6', '8', '12', '16'] },
        { key: 'soket_tipi', label: 'Soket Tipi', tip: 'secim', secenekler: ['LGA1200', 'LGA1700', 'AM4', 'AM5'] },
        { key: 'frekans', label: 'Frekans', tip: 'secim', secenekler: CPU_FREKANS_SECENEKLERI },
    ],

    // Kablolar (Sarf Malzeme) — hepsi aynı "Uzunluk" alanını kullanır
    'HDMI Kablo': KABLO_SABLONU,
    'USB Kablo': KABLO_SABLONU,
    'Ağ (Ethernet) Kablosu': KABLO_SABLONU,
    'Güç Kablosu': KABLO_SABLONU,
    'VGA Kablo': KABLO_SABLONU,
    'DisplayPort Kablo': KABLO_SABLONU,

    // Yazıcı Malzemeleri (Sarf Malzeme)
    'Toner': [
        { key: 'renk', label: 'Renk', tip: 'secim', secenekler: ['Siyah', 'Cyan', 'Magenta', 'Sarı'], isimdeGoster: true },
        { key: 'uyumlu_model', label: 'Uyumlu Yazıcı Modeli', tip: 'secim', secenekler: ['HP LaserJet Pro M404dn', 'HP LaserJet M1005', 'Canon i-SENSYS LBP', 'Brother HL-L2320D'] },
    ],
    'Mürekkep Kartuşu': [
        { key: 'renk', label: 'Renk', tip: 'secim', secenekler: ['Siyah', 'Cyan', 'Magenta', 'Sarı', 'Renkli (Kombine)'], isimdeGoster: true },
        { key: 'uyumlu_model', label: 'Uyumlu Yazıcı Modeli', tip: 'secim', secenekler: ['Canon Pixma G3411', 'Canon Pixma G2411', 'HP DeskJet 2320', 'Epson L3210'] },
    ],
    'Yazıcı Kağıdı': [
        { key: 'boyut', label: 'Boyut', tip: 'secim', secenekler: ['A4', 'A3', 'A5', 'Etiket'], isimdeGoster: true },
        { key: 'gramaj', label: 'Gramaj', tip: 'secim', secenekler: ['70gr', '80gr', '90gr', '100gr+'] },
    ],

    // Ofis/Genel Sarf
    'Pil/Batarya': [
        { key: 'tip', label: 'Tip', tip: 'secim', secenekler: ['AA', 'AAA', '9V', 'CMOS (Düğme Pil)', 'Diğer'], isimdeGoster: true },
    ],
    'Temizlik Malzemesi': [
        { key: 'tur', label: 'Tür', tip: 'secim', secenekler: ['Ekran Temizleyici', 'Klavye Spreyi', 'Alkollü Mendil', 'Toz Alma Spreyi'], isimdeGoster: true },
    ],

    // Bağlantı/Adaptör (Sarf Malzeme)
    'Görüntü Çevirici': [
        { key: 'tur', label: 'Tür', tip: 'secim', secenekler: ['HDMI - VGA', 'VGA - HDMI', 'USB-C - HDMI', 'DisplayPort - HDMI', 'Diğer'], isimdeGoster: true },
    ],
    'Şarj Adaptörü': [
        { key: 'guc', label: 'Güç (Watt)', tip: 'secim', secenekler: ['18W', '30W', '45W', '65W', '90W', '120W+'], isimdeGoster: true },
        { key: 'uc_tipi', label: 'Uç Tipi', tip: 'secim', secenekler: ['USB-C', 'Magsafe', 'Yuvarlak Uç (Laptop)', 'Diğer'] },
    ],
    'Priz/Multipriz': [
        { key: 'giris_sayisi', label: 'Giriş Sayısı', tip: 'secim', secenekler: ['2', '3', '4', '6', '8+'], isimdeGoster: true },
        { key: 'kablo_uzunlugu', label: 'Kablo Uzunluğu', tip: 'secim', secenekler: KABLO_UZUNLUK_SECENEKLERI },
    ],

    // Diğer izlenebilir cihazlar
    'Webcam': [
        { key: 'cozunurluk', label: 'Çözünürlük', tip: 'secim', secenekler: ['720p (HD)', '1080p (Full HD)', '4K'], isimdeGoster: true },
    ],
    'Kulaklık/Hoparlör': [
        { key: 'tur', label: 'Tür', tip: 'secim', secenekler: ['Kulaklık', 'Kulaklık (Mikrofonlu)', 'Hoparlör'], isimdeGoster: true },
        { key: 'baglanti', label: 'Bağlantı', tip: 'secim', secenekler: ['Kablolu (3.5mm)', 'USB', 'Bluetooth'] },
    ],
    'Barkod Okuyucu': [
        { key: 'baglanti', label: 'Bağlantı', tip: 'secim', secenekler: ['USB (Kablolu)', 'Kablosuz'], isimdeGoster: true },
    ],
    'UPS': [
        { key: 'guc', label: 'Güç (VA)', tip: 'secim', secenekler: ['650VA', '850VA', '1000VA', '1500VA', '2000VA+'], isimdeGoster: true },
        { key: 'yedekleme_suresi', label: 'Yedekleme Süresi', tip: 'secim', secenekler: ['~5 dakika', '~10 dakika', '~15 dakika', '~20 dakika', '~30 dakika', '~45 dakika', '~60 dakika (tam yükte)'] },
    ],
    'Modem': [
        { key: 'baglanti_tipi', label: 'Bağlantı Tipi', tip: 'secim', secenekler: ['ADSL/VDSL', 'Fiber', '4G/5G'], isimdeGoster: true },
    ],
    'IP Telefon': [
        { key: 'ekran', label: 'Ekran', tip: 'secim', secenekler: ['Var', 'Yok'] },
    ],
};
