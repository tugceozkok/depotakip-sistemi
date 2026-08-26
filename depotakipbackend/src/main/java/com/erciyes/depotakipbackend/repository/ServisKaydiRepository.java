package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.ServisKaydi;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ServisKaydiRepository extends JpaRepository<ServisKaydi, Long>, JpaSpecificationExecutor<ServisKaydi> {

    @EntityGraph(attributePaths = {
            "envanterKalemi", "envanterKalemi.durumDegeri", "envanterKalemi.urunKatalog", "envanterKalemi.urunKatalog.kategori",
            "kategori", "lokasyon", "anaBirimLokasyon", "personel", "islemYapan", "kondisyonDegeri", "yapilanIslemler", "yapilanIslemler.listeDegeri"
    })
    List<ServisKaydi> findByEnvanterKalemiBarkodOrderByIslemTarihiDesc(String barkod);

    @EntityGraph(attributePaths = {
            "envanterKalemi", "envanterKalemi.durumDegeri", "envanterKalemi.urunKatalog", "envanterKalemi.urunKatalog.kategori",
            "kategori", "lokasyon", "anaBirimLokasyon", "personel", "islemYapan", "kondisyonDegeri", "yapilanIslemler", "yapilanIslemler.listeDegeri"
    })
    List<ServisKaydi> findByEnvanterKalemiIdOrderByIslemTarihiDesc(Long envanterKalemiId);

    @EntityGraph(attributePaths = {
            "envanterKalemi", "envanterKalemi.durumDegeri", "envanterKalemi.urunKatalog", "envanterKalemi.urunKatalog.kategori",
            "kategori", "lokasyon", "anaBirimLokasyon", "personel", "islemYapan", "kondisyonDegeri", "yapilanIslemler", "yapilanIslemler.listeDegeri"
    })
    List<ServisKaydi> findByIdInOrderByIslemTarihiDesc(List<Long> ids);

    // --- SIK ARIZALANAN CİHAZLAR (ServisKaydi Sayısına Göre) ---
    @Query("SELECT s.envanterKalemi.id, s.envanterKalemi.barkod, " +
           "CONCAT(COALESCE(uk.marka, ''), ' ', COALESCE(uk.model, uk.ad)), " +
           "s.envanterKalemi.durum, MAX(s.islemTarihi), COUNT(s.id) " +
           "FROM ServisKaydi s " +
           "JOIN s.envanterKalemi ek " +
           "JOIN ek.urunKatalog uk " +
           "WHERE ek.durum <> com.erciyes.depotakipbackend.entity.CihazDurumu.HURDA " +
           "GROUP BY s.envanterKalemi.id, s.envanterKalemi.barkod, uk.marka, uk.model, uk.ad, s.envanterKalemi.durum " +
           "HAVING COUNT(s.id) >= :esik " +
           "ORDER BY COUNT(s.id) DESC")
    List<Object[]> findSikArizalananCihazlar(@Param("esik") long esik);

    // --- AGGREGATION QUERIES FOR HISTORICAL REPORTS ---

    // 1. Belirli tarih aralığında toplam servis sayısı (COUNT(ServisKaydi) = 1 kuralı)
    @Query("SELECT COUNT(s) FROM ServisKaydi s WHERE s.islemTarihi >= :baslangic AND s.islemTarihi < :bitis")
    long countServislerTarihAraliginda(@Param("baslangic") LocalDateTime baslangic, @Param("bitis") LocalDateTime bitis);

    // 2. Yapılan işlem türü dağılımı (Tarihsel islemAdiSnapshot üzerinden — ListeDegeri adı değişse bile geçmiş rapor değişmez)
    @Query("SELECT yi.listeDegeri.id, yi.islemAdiSnapshot, COUNT(s.id) " +
           "FROM ServisKaydi s " +
           "JOIN s.yapilanIslemler yi " +
           "WHERE s.islemTarihi >= :baslangic AND s.islemTarihi < :bitis " +
           "GROUP BY yi.listeDegeri.id, yi.islemAdiSnapshot " +
           "ORDER BY COUNT(s.id) DESC")
    List<Object[]> findYapilanIslemIstatistikleri(@Param("baslangic") LocalDateTime baslangic, @Param("bitis") LocalDateTime bitis);

    // 3. Fakülte / Ana Birim bazlı servis sayıları (Event-time snapshot üzerinden)
    @Query("SELECT s.anaBirimLokasyon.id, s.anaBirimAdiSnapshot, COUNT(s.id) " +
           "FROM ServisKaydi s " +
           "WHERE s.islemTarihi >= :baslangic AND s.islemTarihi < :bitis " +
           "GROUP BY s.anaBirimLokasyon.id, s.anaBirimAdiSnapshot " +
           "ORDER BY COUNT(s.id) DESC")
    List<Object[]> findFakulteServisDagilimi(@Param("baslangic") LocalDateTime baslangic, @Param("bitis") LocalDateTime bitis);

    // 4. Fakülte + Yapılan İşlem çapraz dağılımı (Event-time fakülte ve işlem adı snapshot'ları üzerinden)
    @Query("SELECT s.anaBirimLokasyon.id, s.anaBirimAdiSnapshot, yi.listeDegeri.id, yi.islemAdiSnapshot, COUNT(s.id) " +
           "FROM ServisKaydi s " +
           "JOIN s.yapilanIslemler yi " +
           "WHERE s.islemTarihi >= :baslangic AND s.islemTarihi < :bitis " +
           "GROUP BY s.anaBirimLokasyon.id, s.anaBirimAdiSnapshot, yi.listeDegeri.id, yi.islemAdiSnapshot " +
           "ORDER BY s.anaBirimAdiSnapshot, COUNT(s.id) DESC")
    List<Object[]> findFakulteVeIslemCaprazDagilimi(@Param("baslangic") LocalDateTime baslangic, @Param("bitis") LocalDateTime bitis);

    // 5. Kategori bazlı servis dağılımı (Event-time kategori snapshot üzerinden)
    @Query("SELECT s.kategori.id, s.kategoriAdiSnapshot, COUNT(s.id) " +
           "FROM ServisKaydi s " +
           "WHERE s.islemTarihi >= :baslangic AND s.islemTarihi < :bitis " +
           "GROUP BY s.kategori.id, s.kategoriAdiSnapshot " +
           "ORDER BY COUNT(s.id) DESC")
    List<Object[]> findKategoriServisDagilimi(@Param("baslangic") LocalDateTime baslangic, @Param("bitis") LocalDateTime bitis);

    // --- USAGE CHECK METHODS FOR SAFE DELETE / DEACTIVATE ---
    boolean existsByEnvanterKalemiId(Long envanterKalemiId);

    boolean existsByKondisyonDegeriId(Long kondisyonDegeriId);

    boolean existsByPersonelId(Long personelId);

    boolean existsByIslemYapanId(Long islemYapanId);

    boolean existsByKategoriId(Long kategoriId);

    boolean existsByLokasyonIdOrAnaBirimLokasyonId(Long lokasyonId, Long anaBirimLokasyonId);
}
