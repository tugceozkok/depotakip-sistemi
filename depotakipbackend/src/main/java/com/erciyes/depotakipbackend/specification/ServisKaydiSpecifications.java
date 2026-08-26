package com.erciyes.depotakipbackend.specification;

import com.erciyes.depotakipbackend.dto.rapor.ServisRaporFiltreRequest;
import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import com.erciyes.depotakipbackend.entity.ServisKaydi;
import com.erciyes.depotakipbackend.entity.ServisKaydiYapilanIslem;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class ServisKaydiSpecifications {

    private ServisKaydiSpecifications() {
    }

    public static Specification<ServisKaydi> filtrele(ServisRaporFiltreRequest f) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (f == null) {
                return cb.and(predicates.toArray(new Predicate[0]));
            }

            // 1. Tarih Aralığı Filtreleri (Event-time islem_tarihi)
            if (f.getBaslangicTarihi() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("islemTarihi"), f.getBaslangicTarihi().atStartOfDay()));
            }
            if (f.getBitisTarihi() != null) {
                predicates.add(cb.lessThan(root.get("islemTarihi"), f.getBitisTarihi().plusDays(1).atStartOfDay()));
            }

            // 2. Tarihsel Event-time Lokasyon / Fakülte Filtreleri
            if (f.getAnaBirimLokasyonId() != null) {
                predicates.add(cb.equal(root.get("anaBirimLokasyon").get("id"), f.getAnaBirimLokasyonId()));
            }
            if (f.getLokasyonId() != null) {
                predicates.add(cb.equal(root.get("lokasyon").get("id"), f.getLokasyonId()));
            }

            // 3. Tarihsel Event-time Kategori Filtresi
            if (f.getKategoriId() != null) {
                predicates.add(cb.equal(root.get("kategori").get("id"), f.getKategoriId()));
            }

            // 4. Tarihsel Event-time Kondisyon Filtresi (ServisKaydi.kondisyonDegeri / kondisyonAdiSnapshot)
            if (f.getKondisyonId() != null) {
                predicates.add(cb.equal(root.get("kondisyonDegeri").get("id"), f.getKondisyonId()));
            } else if (f.getKondisyon() != null && !f.getKondisyon().isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("kondisyonAdiSnapshot")), f.getKondisyon().toLowerCase().trim()));
            }

            // 5. Tarihsel Event-time Cihaz Durumu (Operasyonel)
            if (f.getDurum() != null) {
                predicates.add(cb.equal(root.get("durumSonrasi"), f.getDurum()));
            }

            // 5. Tarihsel Event-time Zimmetli Personel
            if (f.getPersonelId() != null) {
                predicates.add(cb.equal(root.get("personel").get("id"), f.getPersonelId()));
            }

            // 6. İşlemi Yapan Kullanıcı
            if (f.getIslemYapanId() != null) {
                predicates.add(cb.equal(root.get("islemYapan").get("id"), f.getIslemYapanId()));
            }

            // 7. Yapılan İşlem Filtresi (Join Entity üzerinden)
            if (f.getYapilanIslemId() != null) {
                Join<ServisKaydi, ServisKaydiYapilanIslem> islemJoin = root.join("yapilanIslemler", JoinType.INNER);
                predicates.add(cb.equal(islemJoin.get("listeDegeri").get("id"), f.getYapilanIslemId()));
                if (query != null) {
                    query.distinct(true);
                }
            }

            // 8. Cihaz Barkodu Arama
            if (f.getBarkod() != null && !f.getBarkod().isBlank()) {
                Join<ServisKaydi, EnvanterKalemi> kalemJoin = root.join("envanterKalemi", JoinType.INNER);
                predicates.add(cb.like(cb.lower(kalemJoin.get("barkod")), "%" + f.getBarkod().toLowerCase().trim() + "%"));
            }

            // 9. Ürün / Model / Marka Adı Arama
            if (f.getUrunAdi() != null && !f.getUrunAdi().isBlank()) {
                String term = "%" + f.getUrunAdi().toLowerCase().trim() + "%";
                Join<ServisKaydi, EnvanterKalemi> kalemJoin = root.join("envanterKalemi", JoinType.INNER);
                Join<EnvanterKalemi, UrunKatalog> katalogJoin = kalemJoin.join("urunKatalog", JoinType.INNER);
                predicates.add(cb.or(
                        cb.like(cb.lower(katalogJoin.get("ad")), term),
                        cb.like(cb.lower(katalogJoin.get("marka")), term),
                        cb.like(cb.lower(katalogJoin.get("model")), term)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
