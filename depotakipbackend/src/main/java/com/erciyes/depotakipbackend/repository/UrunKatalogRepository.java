package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.KategoriTipi;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UrunKatalogRepository extends JpaRepository<UrunKatalog, Long> {

    @Override
    @EntityGraph(attributePaths = {"kategori"})
    List<UrunKatalog> findAll();

    // Not: kategori LAZY olduğu için getter ile tetiklenen init, nesneyi hâlâ bir Hibernate
    // proxy sınıfı olarak bırakır; Jackson bunu serileştirirken ByteBuddyInterceptor hatası
    // verir. EntityGraph ile baştan gerçek sınıf olarak yükleniyor.
    @Override
    @EntityGraph(attributePaths = {"kategori"})
    Optional<UrunKatalog> findById(Long id);

    boolean existsByKategoriId(Long kategoriId);

    // kategoriSil'de force=true iken bu kategoriye bağlı her ürünü tek tek force-silebilmek için
    List<UrunKatalog> findByKategoriId(Long kategoriId);

    // Sarf malzeme dedup güvencesi: aynı kategori + aynı (otomatik üretilen) ad'a
    // sahip bir satır zaten var mı diye bakmak için — bkz. katalogEkle()
    Optional<UrunKatalog> findByKategoriIdAndAd(Long kategoriId, String ad);

    // Dashboard için bellek tüketmeden doğrudan veritabanında kritik stok sayımı
    @Query("SELECT COUNT(u) FROM UrunKatalog u WHERE u.kategori.tip = :kategoriTipi AND u.stokAdedi IS NOT NULL AND u.stokAdedi <= :esik")
    long countKritikStokSarfMalzemeleri(
            @Param("kategoriTipi") KategoriTipi kategoriTipi,
            @Param("esik") Integer esik
    );

    // JSONB teknik özellik değer kontrolü (ListeDegeri kullanım denetimi için)
    @Query(value = "SELECT EXISTS(SELECT 1 FROM urun_katalog WHERE teknik_ozellikler->>:alanAnahtari = :deger)", nativeQuery = true)
    boolean existsByTeknikOzellikDegeri(@Param("alanAnahtari") String alanAnahtari, @Param("deger") String deger);

    // JSONB teknik özellik anahtar kontrolü (TeknikOzellikAlani kullanım denetimi için)
    @Query(value = "SELECT EXISTS(SELECT 1 FROM urun_katalog WHERE kategori_id = :kategoriId AND (teknik_ozellikler ->> :alanAnahtari) IS NOT NULL)", nativeQuery = true)
    boolean existsByTeknikOzellikKey(@Param("kategoriId") Long kategoriId, @Param("alanAnahtari") String alanAnahtari);
}