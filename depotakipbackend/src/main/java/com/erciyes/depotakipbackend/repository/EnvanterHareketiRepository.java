package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.entity.IslemTipi;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface EnvanterHareketiRepository extends JpaRepository<EnvanterHareketi, Long>, JpaSpecificationExecutor<EnvanterHareketi> {

    // Barkoda göre hareketleri tarihe göre yeniden eskiye (azalan) sıralayarak getirir
    // Not: envanterKalemi'nin kendi LAZY ilişkileri de (urunKatalog, lokasyon, zimmetliPersonel,
    // takildigiCihaz) açıkça listelenmeli; yoksa Jackson bunları başlatılmamış proxy olarak
    // serileştirmeye çalışıp hata verir.
    @EntityGraph(attributePaths = {
            "envanterKalemi", "envanterKalemi.urunKatalog", "envanterKalemi.urunKatalog.kategori",
            "envanterKalemi.lokasyon", "envanterKalemi.zimmetliPersonel", "envanterKalemi.zimmetliPersonel.departman",
            "envanterKalemi.durumDegeri",
            "envanterKalemi.takildigiCihaz", "envanterKalemi.takildigiCihaz.urunKatalog",
            "envanterKalemi.takildigiCihaz.urunKatalog.kategori", "envanterKalemi.takildigiCihaz.lokasyon",
            "envanterKalemi.takildigiCihaz.zimmetliPersonel", "envanterKalemi.takildigiCihaz.zimmetliPersonel.departman",
            "envanterKalemi.takildigiCihaz.durumDegeri",
            "urunKatalog", "urunKatalog.kategori",
            "eskiLokasyon", "yeniLokasyon", "eskiPersonel", "eskiPersonel.departman",
            "yeniPersonel", "yeniPersonel.departman", "islemYapan", "teslimEdenBolumu",
            "bakimTuruDegeri", "yapilanIslemDegerleri"
    })
    List<EnvanterHareketi> findByEnvanterKalemiBarkodOrderByIslemTarihiDesc(String barkod);

    // Hareket Geçmişi (Loglar) ekranı için tüm hareketleri tarihe göre azalan sıralayarak getirir
    @EntityGraph(attributePaths = {
            "envanterKalemi", "envanterKalemi.urunKatalog", "envanterKalemi.urunKatalog.kategori",
            "envanterKalemi.lokasyon", "envanterKalemi.zimmetliPersonel", "envanterKalemi.zimmetliPersonel.departman",
            "envanterKalemi.durumDegeri",
            "envanterKalemi.takildigiCihaz", "envanterKalemi.takildigiCihaz.urunKatalog",
            "envanterKalemi.takildigiCihaz.urunKatalog.kategori", "envanterKalemi.takildigiCihaz.lokasyon",
            "envanterKalemi.takildigiCihaz.zimmetliPersonel", "envanterKalemi.takildigiCihaz.zimmetliPersonel.departman",
            "envanterKalemi.takildigiCihaz.durumDegeri",
            "urunKatalog", "urunKatalog.kategori",
            "eskiLokasyon", "yeniLokasyon", "eskiPersonel", "eskiPersonel.departman",
            "yeniPersonel", "yeniPersonel.departman", "islemYapan", "teslimEdenBolumu",
            "bakimTuruDegeri", "yapilanIslemDegerleri"
    })
    List<EnvanterHareketi> findAllByOrderByIslemTarihiDesc();

    // Hareket Geçmişi filtreleme/dışa aktarma akışında kullanılır: önce
    // EnvanterHareketiSpecifications ile (fetch join'siz) eşleşen id'ler bulunur, sonra bu id'lerin
    // tam kaydı burada EntityGraph ile (LAZY proxy hatası yaşamadan) tarihe göre azalan getirilir.
    @EntityGraph(attributePaths = {
            "envanterKalemi", "envanterKalemi.urunKatalog", "envanterKalemi.urunKatalog.kategori",
            "envanterKalemi.lokasyon", "envanterKalemi.zimmetliPersonel", "envanterKalemi.zimmetliPersonel.departman",
            "envanterKalemi.durumDegeri",
            "envanterKalemi.takildigiCihaz", "envanterKalemi.takildigiCihaz.urunKatalog",
            "envanterKalemi.takildigiCihaz.urunKatalog.kategori", "envanterKalemi.takildigiCihaz.lokasyon",
            "envanterKalemi.takildigiCihaz.zimmetliPersonel", "envanterKalemi.takildigiCihaz.zimmetliPersonel.departman",
            "envanterKalemi.takildigiCihaz.durumDegeri",
            "urunKatalog", "urunKatalog.kategori",
            "eskiLokasyon", "yeniLokasyon", "eskiPersonel", "eskiPersonel.departman",
            "yeniPersonel", "yeniPersonel.departman", "islemYapan", "teslimEdenBolumu",
            "bakimTuruDegeri", "yapilanIslemDegerleri"
    })
    List<EnvanterHareketi> findByIdInOrderByIslemTarihiDesc(List<Long> idler);

    // "Tekrar" sayısını otomatik hesaplamak için: bu cihaz + bu işlem türü kombinasyonunda
    // şu ana kadar kaç kayıt var (yeni kayıt bu sayının bir fazlası olacak)
    long countByEnvanterKalemiIdAndIslemTipi(Long envanterKalemiId, IslemTipi islemTipi);

    // Bir lokasyonu silmeden önce, geçmiş hareketlerde (eski/yeni lokasyon olarak) kullanılmış mı kontrolü için
    boolean existsByEskiLokasyonIdOrYeniLokasyonId(Long eskiLokasyonId, Long yeniLokasyonId);

    // Bir lokasyonu silmeden önce, geçmiş hareketlerde "Teslim Eden Bölümü" olarak kullanılmış mı kontrolü için
    boolean existsByTeslimEdenBolumuId(Long teslimEdenBolumuId);

    // Bir personeli silmeden önce, geçmiş hareketlerde (eski/yeni personel olarak) kullanılmış mı kontrolü için
    boolean existsByEskiPersonelIdOrYeniPersonelId(Long eskiPersonelId, Long yeniPersonelId);

    // Kullanıcı ve liste değeri referans kontrolleri
    boolean existsByIslemYapanId(Long islemYapanId);

    boolean existsByBakimTuruDegeriId(Long bakimTuruDegeriId);

    @Query("SELECT EXISTS(SELECT 1 FROM EnvanterHareketi h JOIN h.yapilanIslemDegerleri yi WHERE yi.id = :id)")
    boolean existsByYapilanIslemDegerleriId(@Param("id") Long id);

    // Bir cihazı silmeden önce, üzerinde hiç hareket kaydı var mı kontrolü için
    // (denetim izi bırakmamak adına, hareket görmüş cihazlar silinemez)
    boolean existsByEnvanterKalemiId(Long envanterKalemiId);

    // Aynı kontrol, ama cihazın kendi "ilk kayıt" hareketi (KAYIT_OLUSTURULDU) hariç tutulur —
    // hiç kullanılmamış (zimmetlenmemiş/taşınmamış/vs.) yeni eklenen bir cihaz yine de silinebilmeli.
    boolean existsByEnvanterKalemiIdAndIslemTipiNot(Long envanterKalemiId, IslemTipi islemTipi);

    // Bir ürün kataloğu (sarf malzeme) kaydını silmeden önce, gönderim hareketi var mı kontrolü için
    boolean existsByUrunKatalogId(Long urunKatalogId);

    // Aynı kontrol, "ilk kayıt" hariç — hiç gönderimi yapılmamış yeni bir sarf malzeme ürünü silinebilmeli.
    boolean existsByUrunKatalogIdAndIslemTipiNot(Long urunKatalogId, IslemTipi islemTipi);

    // cihazSil/katalogSil, yukarıdaki kontrolü geçtiyse (yani sadece kendi KAYIT_OLUSTURULDU
    // kaydı varsa) o kaydı da silip asıl entity'yi silebilsin diye
    void deleteByEnvanterKalemiId(Long envanterKalemiId);
    void deleteByUrunKatalogId(Long urunKatalogId);

    // lokasyonSil(force=true): geçmiş hareket kayıtlarındaki lokasyon referanslarını (nullable
    // FK'ler) temizler — denetim metni (o anki lokasyon adı zaten metinde değil, ilişkiden
    // okunuyor olsaydı burada kaybolurdu, ama bu alanlar salt referans olduğu için audit
    // satırının kendisi bozulmadan kalır, sadece "hangi lokasyon" bilgisi artık görünmez).
    @Modifying
    @Query("UPDATE EnvanterHareketi h SET h.eskiLokasyon = null WHERE h.eskiLokasyon.id = :lokasyonId")
    void eskiLokasyonuTemizle(@Param("lokasyonId") Long lokasyonId);

    @Modifying
    @Query("UPDATE EnvanterHareketi h SET h.yeniLokasyon = null WHERE h.yeniLokasyon.id = :lokasyonId")
    void yeniLokasyonuTemizle(@Param("lokasyonId") Long lokasyonId);

    @Modifying
    @Query("UPDATE EnvanterHareketi h SET h.teslimEdenBolumu = null WHERE h.teslimEdenBolumu.id = :lokasyonId")
    void teslimEdenBolumunuTemizle(@Param("lokasyonId") Long lokasyonId);

    // personelSil(force=true): geçmiş hareket kayıtlarındaki personel referanslarını temizler
    @Modifying
    @Query("UPDATE EnvanterHareketi h SET h.eskiPersonel = null WHERE h.eskiPersonel.id = :personelId")
    void eskiPersoneliTemizle(@Param("personelId") Long personelId);

    @Modifying
    @Query("UPDATE EnvanterHareketi h SET h.yeniPersonel = null WHERE h.yeniPersonel.id = :personelId")
    void yeniPersoneliTemizle(@Param("personelId") Long personelId);
}