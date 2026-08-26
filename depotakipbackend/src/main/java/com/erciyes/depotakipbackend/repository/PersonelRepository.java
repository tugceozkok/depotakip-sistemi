package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.Personel;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PersonelRepository extends JpaRepository<Personel, Long> {

    boolean existsBySicilNo(String sicilNo);

    // Bir lokasyonu (departmanı) silmeden önce, o birime bağlı personel var mı kontrolü için
    boolean existsByDepartmanId(Long departmanId);

    // lokasyonSil(force=true): bu birime bağlı personelin departman referansını (nullable FK) temizler
    @Modifying
    @Query("UPDATE Personel p SET p.departman = null WHERE p.departman.id = :departmanId")
    void departmaniTemizle(@Param("departmanId") Long departmanId);

    @Override
    @EntityGraph(attributePaths = {"departman"})
    List<Personel> findAll();

    @EntityGraph(attributePaths = {"departman"})
    List<Personel> findByAktifTrueOrderByIdAsc();

    boolean existsBySicilNoAndIdNot(String sicilNo, Long id);

    // personelGuncelle gibi id ile yükleyip yanıt olarak geri döndüren akışlarda
    // departman'ın başlatılmamış proxy olarak kalıp Jackson'ı patlatmaması için
    @Override
    @EntityGraph(attributePaths = {"departman"})
    Optional<Personel> findById(Long id);
}