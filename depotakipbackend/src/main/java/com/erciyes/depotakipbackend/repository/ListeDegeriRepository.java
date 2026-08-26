package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.ListeDegeri;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ListeDegeriRepository extends JpaRepository<ListeDegeri, Long> {

    List<ListeDegeri> findByListeAnahtariOrderBySiraNoAsc(String listeAnahtari);

    List<ListeDegeri> findByListeAnahtariAndAktifTrueOrderBySiraNoAsc(String listeAnahtari);

    boolean existsByListeAnahtariAndDeger(String listeAnahtari, String deger);

    boolean existsByListeAnahtariAndDegerAndIdNot(String listeAnahtari, String deger, Long id);

    boolean existsByListeAnahtariAndDegerIgnoreCase(String listeAnahtari, String deger);

    boolean existsByListeAnahtariAndDegerIgnoreCaseAndIdNot(String listeAnahtari, String deger, Long id);

    // Durum/Bakım Türü/Yapılan İşlem gibi alanlarda, kullanıcının gönderdiği metin değerini
    // (ör. "Sıfır Alınmış") gerçek FK ilişkisine çözümlemek için — 3NF: bu alanlar artık serbest
    // metin değil, liste_degerleri tablosuna referans.
    Optional<ListeDegeri> findByListeAnahtariAndDeger(String listeAnahtari, String deger);

    Optional<ListeDegeri> findByListeAnahtariAndDegerIgnoreCase(String listeAnahtari, String deger);

    Optional<ListeDegeri> findTopByListeAnahtariOrderBySiraNoDesc(String listeAnahtari);

    boolean existsByListeAnahtari(String listeAnahtari);
}
