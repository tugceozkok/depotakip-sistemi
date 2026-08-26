package com.erciyes.depotakipbackend.dto;

import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.entity.Personel;

import java.time.format.DateTimeFormatter;

// Hareket dışa aktarımında (Excel/PDF) hangi sütunların dosyaya dahil edileceğini seçmek için
// kullanılır (kullanıcı isteğindeki "hangi bilgilerin indirilen dosyada olacağı seçilmiyor"
// eksikliğini gidermek için eklendi). Her sabit, kendi Türkçe başlığını ve EnvanterHareketi'nden
// nasıl okunacağını taşır — Excel ve PDF yazıcıları aynı listeyi kullanır, sütun mantığı tek yerde.
public enum HareketExportAlan {
    TARIH("Tarih") {
        public String getir(EnvanterHareketi h) {
            return h.getIslemTarihi() != null ? h.getIslemTarihi().format(TARIH_FORMAT) : "";
        }
    },
    BARKOD("Barkod") {
        public String getir(EnvanterHareketi h) {
            return h.getEnvanterKalemi() != null ? h.getEnvanterKalemi().getBarkod() : "";
        }
    },
    URUN_ADI("Ürün/Malzeme") {
        public String getir(EnvanterHareketi h) {
            if (h.getEnvanterKalemi() != null) return h.getEnvanterKalemi().getUrunKatalog().getAd();
            if (h.getUrunKatalog() != null) return h.getUrunKatalog().getAd();
            return "";
        }
    },
    KATEGORI("Kategori") {
        public String getir(EnvanterHareketi h) {
            if (h.getEnvanterKalemi() != null) return h.getEnvanterKalemi().getUrunKatalog().getKategori().getName();
            if (h.getUrunKatalog() != null) return h.getUrunKatalog().getKategori().getName();
            return "";
        }
    },
    YAPILAN_ISLEMLER("Yapılan İşlem(ler)") {
        public String getir(EnvanterHareketi h) {
            return String.join(", ", h.getYapilanIslemler());
        }
    },
    DEGISEN_ALAN("Değişen Alan") {
        public String getir(EnvanterHareketi h) {
            return h.getAlanAdi() != null ? h.getAlanAdi() : "";
        }
    },
    ESKI_DEGER("Eski Değer") {
        public String getir(EnvanterHareketi h) {
            return h.getEskiDegerMetin() != null ? h.getEskiDegerMetin() : "";
        }
    },
    YENI_DEGER("Yeni Değer") {
        public String getir(EnvanterHareketi h) {
            return h.getYeniDegerMetin() != null ? h.getYeniDegerMetin() : "";
        }
    },
    ESKI_LOKASYON("Eski Lokasyon") {
        public String getir(EnvanterHareketi h) {
            return h.getEskiLokasyon() != null ? h.getEskiLokasyon().getName() : "";
        }
    },
    YENI_LOKASYON("Yeni Lokasyon") {
        public String getir(EnvanterHareketi h) {
            return h.getYeniLokasyon() != null ? h.getYeniLokasyon().getName() : "";
        }
    },
    ESKI_PERSONEL("Eski Personel") {
        public String getir(EnvanterHareketi h) {
            return adSoyad(h.getEskiPersonel());
        }
    },
    YENI_PERSONEL("Yeni Personel") {
        public String getir(EnvanterHareketi h) {
            return adSoyad(h.getYeniPersonel());
        }
    },
    ADET("Adet") {
        public String getir(EnvanterHareketi h) {
            return h.getAdet() != null ? String.valueOf(h.getAdet()) : "";
        }
    },
    ISLEM_YAPAN("İşlemi Yapan") {
        public String getir(EnvanterHareketi h) {
            return h.getIslemYapan() != null ? h.getIslemYapan().getUsername() : "";
        }
    },
    ACIKLAMA("Açıklama") {
        public String getir(EnvanterHareketi h) {
            return h.getAciklama() != null ? h.getAciklama() : "";
        }
    },
    EBYS_NO("EBYS No") {
        public String getir(EnvanterHareketi h) {
            return h.getEbysNo() != null ? h.getEbysNo() : "";
        }
    },
    EBYS_CEVAP_NO("EBYS Cevap No") {
        public String getir(EnvanterHareketi h) {
            return h.getEbysCevapNo() != null ? h.getEbysCevapNo() : "";
        }
    },
    GELDIGI_YER("Geldiği Yer") {
        public String getir(EnvanterHareketi h) {
            return h.getGeldigiYer() != null ? h.getGeldigiYer() : "";
        }
    };

    // Dosyaya hiçbir alan seçilmeden istek atıldığında kullanılacak varsayılan sütun seti
    public static final java.util.List<HareketExportAlan> VARSAYILAN = java.util.List.of(
            TARIH, BARKOD, URUN_ADI, KATEGORI, YAPILAN_ISLEMLER, DEGISEN_ALAN, ESKI_DEGER, YENI_DEGER,
            ESKI_LOKASYON, YENI_LOKASYON, ESKI_PERSONEL, YENI_PERSONEL, ISLEM_YAPAN, ACIKLAMA
    );

    private static final DateTimeFormatter TARIH_FORMAT = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");

    private final String baslik;

    HareketExportAlan(String baslik) {
        this.baslik = baslik;
    }

    public String getBaslik() {
        return baslik;
    }

    public abstract String getir(EnvanterHareketi h);

    private static String adSoyad(Personel p) {
        return p != null ? p.getAd() + " " + p.getSoyad() : "";
    }
}
