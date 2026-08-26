package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface EnvanterKalemiRepository extends JpaRepository<EnvanterKalemi, Long> {

    // Barkod okutulduğunda cihazı bulacak metod.
    // Personel bilgisini de tek SQL ile çekmek için "zimmetliPersonel" eklendi.
    @EntityGraph(attributePaths = {"urunKatalog", "urunKatalog.kategori", "lokasyon", "zimmetliPersonel", "zimmetliPersonel.departman", "durumDegeri", "takildigiCihaz", "takildigiCihaz.urunKatalog", "takildigiCihaz.urunKatalog.kategori", "takildigiCihaz.lokasyon", "takildigiCihaz.zimmetliPersonel", "takildigiCihaz.zimmetliPersonel.departman", "takildigiCihaz.durumDegeri"})
    Optional<EnvanterKalemi> findByBarkod(String barkod);

    // cihazGuncelle/cihazSil gibi id ile yükleyip yanıt olarak geri döndüren akışlarda
    // aynı ByteBuddyInterceptor serileştirme hatasına düşmemek için findById de eagerly fetch ediyor
    @Override
    @EntityGraph(attributePaths = {"urunKatalog", "urunKatalog.kategori", "lokasyon", "zimmetliPersonel", "zimmetliPersonel.departman", "durumDegeri", "takildigiCihaz", "takildigiCihaz.urunKatalog", "takildigiCihaz.urunKatalog.kategori", "takildigiCihaz.lokasyon", "takildigiCihaz.zimmetliPersonel", "takildigiCihaz.zimmetliPersonel.departman", "takildigiCihaz.durumDegeri"})
    Optional<EnvanterKalemi> findById(Long id);

    // Belirli bir lokasyondaki cihazları listelemek için
    boolean existsByBarkod(String barkod);

    boolean existsByTasinirKayitNo(String tasinirKayitNo);

    // Düzenleme sırasında benzersizlik kontrolünü kendisi hariç yapmak için
    boolean existsByBarkodAndIdNot(String barkod, Long id);

    boolean existsByTasinirKayitNoAndIdNot(String tasinirKayitNo, Long id);

    // Envanter listesi ekranı için, ilişkili verilerle birlikte tüm cihazları getirir
    @EntityGraph(attributePaths = {"urunKatalog", "urunKatalog.kategori", "lokasyon", "zimmetliPersonel", "zimmetliPersonel.departman", "durumDegeri", "takildigiCihaz", "takildigiCihaz.urunKatalog", "takildigiCihaz.urunKatalog.kategori", "takildigiCihaz.lokasyon", "takildigiCihaz.zimmetliPersonel", "takildigiCihaz.zimmetliPersonel.departman", "takildigiCihaz.durumDegeri"})
    List<EnvanterKalemi> findAllByOrderByIdDesc();

    // Bir lokasyonu silmeden önce, o lokasyonda kayıtlı cihaz var mı kontrolü için
    boolean existsByLokasyonId(Long lokasyonId);

    // Bir personeli silmeden önce, üzerine zimmetli cihaz var mı kontrolü için
    boolean existsByZimmetliPersonelId(Long personelId);

    // Durum liste değerinin kullanım kontrolü için
    boolean existsByDurumDegeriId(Long durumDegeriId);

    // Bir ürün kataloğu kaydını silmeden önce, o modelden kayıtlı cihaz var mı kontrolü için
    boolean existsByUrunKatalogId(Long urunKatalogId);

    // katalogSil'de force=true iken bu modelden kayıtlı her cihazı tek tek force-silebilmek için
    List<EnvanterKalemi> findByUrunKatalogId(Long urunKatalogId);

    // Bir cihaza (kasaya) şu an hangi bileşenlerin (RAM, SSD vb.) takılı olduğunu bulmak için
    @EntityGraph(attributePaths = {"urunKatalog", "urunKatalog.kategori", "lokasyon", "zimmetliPersonel", "zimmetliPersonel.departman", "durumDegeri", "takildigiCihaz", "takildigiCihaz.urunKatalog"})
    List<EnvanterKalemi> findByTakildigiCihazId(Long takildigiCihazId);

    // lokasyonSil(force=true): bu lokasyondaki cihazların lokasyon referansını (nullable FK) temizler
    @Modifying
    @Query("UPDATE EnvanterKalemi e SET e.lokasyon = null WHERE e.lokasyon.id = :lokasyonId")
    void lokasyonuTemizle(@Param("lokasyonId") Long lokasyonId);

    // Dashboard sayaçları için durum bazlı cihaz sayısı
    long countByDurum(com.erciyes.depotakipbackend.entity.CihazDurumu durum);

    // personelSil(force=true): bu personele zimmetli cihazların zimmet referansını (nullable FK) temizler
    @Modifying
    @Query("UPDATE EnvanterKalemi e SET e.zimmetliPersonel = null WHERE e.zimmetliPersonel.id = :personelId")
    void zimmetliPersoneliTemizle(@Param("personelId") Long personelId);
}