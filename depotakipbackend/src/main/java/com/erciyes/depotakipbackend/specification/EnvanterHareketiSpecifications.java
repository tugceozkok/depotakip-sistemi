package com.erciyes.depotakipbackend.specification;

import com.erciyes.depotakipbackend.dto.HareketFiltreRequest;
import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import com.erciyes.depotakipbackend.entity.ListeDegeri;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

// Hareket Geçmişi listeleme ve dışa aktarma uçlarının ortak filtre mantığı. Sadece
// predicate/eşleşme kurar; sonuçların EntityGraph ile eager fetch edilmesi için repository
// tarafında ayrıca id listesiyle findByIdInOrderByIslemTarihiDesc çağrılması gerekir (bkz.
// EnvanterHareketiServiceImpl.hareketleriFiltrele) — aksi halde ManyToMany (yapilanIslemDegerleri)
// join'i satırları çoğaltabilir.
public class EnvanterHareketiSpecifications {

    private EnvanterHareketiSpecifications() {
    }

    public static Specification<EnvanterHareketi> filtrele(HareketFiltreRequest f) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (f.getBaslangicTarihi() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("islemTarihi"), f.getBaslangicTarihi().atStartOfDay()));
            }
            if (f.getBitisTarihi() != null) {
                predicates.add(cb.lessThan(root.get("islemTarihi"), f.getBitisTarihi().plusDays(1).atStartOfDay()));
            }
            if (f.getBarkod() != null && !f.getBarkod().isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("envanterKalemi").get("barkod")), "%" + f.getBarkod().toLowerCase() + "%"));
            }
            if (f.getLokasyonId() != null) {
                predicates.add(cb.or(
                        cb.equal(root.get("eskiLokasyon").get("id"), f.getLokasyonId()),
                        cb.equal(root.get("yeniLokasyon").get("id"), f.getLokasyonId())
                ));
            }
            if (f.getPersonelId() != null) {
                predicates.add(cb.or(
                        cb.equal(root.get("eskiPersonel").get("id"), f.getPersonelId()),
                        cb.equal(root.get("yeniPersonel").get("id"), f.getPersonelId())
                ));
            }
            if (f.getIslemYapanId() != null) {
                predicates.add(cb.equal(root.get("islemYapan").get("id"), f.getIslemYapanId()));
            }
            if (f.getKategoriId() != null) {
                // LEFT JOIN kasıtlı: envanterKalemi (cihaz hareketlerinde) veya urunKatalog (sarf
                // malzeme hareketlerinde) birbirine göre null olabilir; INNER JOIN kullanılsaydı
                // sorgunun FROM'una eklenen join, diğer türdeki hareketleri sorgunun tamamından
                // (bu OR'un dışında da) filtrelerdi.
                Join<EnvanterHareketi, EnvanterKalemi> ekJoin = root.join("envanterKalemi", JoinType.LEFT);
                Join<EnvanterKalemi, UrunKatalog> ekUrunJoin = ekJoin.join("urunKatalog", JoinType.LEFT);
                Join<EnvanterHareketi, UrunKatalog> directUrunJoin = root.join("urunKatalog", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.equal(ekUrunJoin.get("kategori").get("id"), f.getKategoriId()),
                        cb.equal(directUrunJoin.get("kategori").get("id"), f.getKategoriId())
                ));
            }
            if (f.getYapilanIslemDegerleriIds() != null && !f.getYapilanIslemDegerleriIds().isEmpty()) {
                Join<EnvanterHareketi, ListeDegeri> join = root.join("yapilanIslemDegerleri");
                predicates.add(join.get("id").in(f.getYapilanIslemDegerleriIds()));
                query.distinct(true);
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
