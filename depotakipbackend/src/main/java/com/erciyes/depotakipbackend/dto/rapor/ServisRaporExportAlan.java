package com.erciyes.depotakipbackend.dto.rapor;

import java.time.format.DateTimeFormatter;
import java.util.List;

public enum ServisRaporExportAlan {

    TARIH("Tarih") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getIslemTarihi() != null ? s.getIslemTarihi().format(TARIH_FORMAT) : "";
        }
    },
    BARKOD("Barkod") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getBarkod() != null ? s.getBarkod() : "";
        }
    },
    URUN_ADI("Demirbaş") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getUrunAdi() != null ? s.getUrunAdi() : "";
        }
    },
    KATEGORI("Kategori") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getKategoriSnapshot() != null ? s.getKategoriSnapshot() : "";
        }
    },
    FAKULTE("Fakülte") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getFakulteSnapshot() != null ? s.getFakulteSnapshot() : "";
        }
    },
    ALT_BIRIM("Alt Birim") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getAltBirimSnapshot() != null ? s.getAltBirimSnapshot() : "";
        }
    },
    YAPILAN_ISLEMLER("Yapılan İşlemler") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getYapilanIslemler() != null ? String.join(", ", s.getYapilanIslemler()) : "";
        }
    },
    KONDISYON("Durum") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getKondisyon() != null ? s.getKondisyon() : "";
        }
    },
    DURUM("Durum") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getDurum() != null ? s.getDurum().name() : "";
        }
    },
    PERSONEL("Zimmetli Personel") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getPersonelSnapshot() != null ? s.getPersonelSnapshot() : "";
        }
    },
    ISLEM_YAPAN("İşlemi Yapan") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getIslemYapanKullanici() != null ? s.getIslemYapanKullanici() : "";
        }
    },
    TEKNISYEN("Teknisyen") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getTeknisyenAdi() != null ? s.getTeknisyenAdi() : "";
        }
    },
    GELDIGI_YER("Geldiği Yer") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getGeldigiYer() != null ? s.getGeldigiYer() : "";
        }
    },
    EBYS_EVRAK_NO("EBYS Evrak No") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getEbysEvrakNo() != null ? s.getEbysEvrakNo() : "";
        }
    },
    EBYS_CEVAP_NO("EBYS Cevap No") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getEbysCevapNo() != null ? s.getEbysCevapNo() : "";
        }
    },
    GENEL_NOT("Genel Not") {
        public String getir(ServisDetayRaporItemResponse s) {
            return s.getGenelNot() != null ? s.getGenelNot() : "";
        }
    };

    public static final List<ServisRaporExportAlan> VARSAYILAN = List.of(
            TARIH, BARKOD, URUN_ADI, KATEGORI, FAKULTE, ALT_BIRIM, YAPILAN_ISLEMLER, KONDISYON, PERSONEL, ISLEM_YAPAN
    );

    private static final DateTimeFormatter TARIH_FORMAT = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");

    private final String baslik;

    ServisRaporExportAlan(String baslik) {
        this.baslik = baslik;
    }

    public String getBaslik() {
        return baslik;
    }

    public abstract String getir(ServisDetayRaporItemResponse s);
}
