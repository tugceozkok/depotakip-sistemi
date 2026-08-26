package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.TeknikOzellikAlani;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TeknikOzellikAlaniRepository extends JpaRepository<TeknikOzellikAlani, Long> {

    List<TeknikOzellikAlani> findByKategoriIdOrderBySiraNoAsc(Long kategoriId);

    List<TeknikOzellikAlani> findByKategoriIdAndAktifTrueOrderBySiraNoAsc(Long kategoriId);

    boolean existsByKategoriIdAndAlanAnahtari(Long kategoriId, String alanAnahtari);

    boolean existsByKategoriIdAndAlanEtiketiIgnoreCase(Long kategoriId, String alanEtiketi);

    boolean existsByKategoriIdAndAlanEtiketiIgnoreCaseAndIdNot(Long kategoriId, String alanEtiketi, Long id);

    Optional<TeknikOzellikAlani> findByKategoriIdAndAlanEtiketiIgnoreCase(Long kategoriId, String alanEtiketi);

    Optional<TeknikOzellikAlani> findTopByKategoriIdOrderBySiraNoDesc(Long kategoriId);
}
