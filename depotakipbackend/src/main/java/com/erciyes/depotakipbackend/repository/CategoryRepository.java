package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    boolean existsByName(String name);

    java.util.Optional<Category> findByName(String name);

    // PostgreSQL ltree cast işlemi için native query eklendi
    @Query(value = "SELECT EXISTS(SELECT 1 FROM categories WHERE path = CAST(:path AS ltree))", nativeQuery = true)
    boolean existsByPath(@Param("path") String path);

    // Bir kategorinin tüm alt kategorilerini (kendisi hariç) getirir; yol değişikliğinde
    // alt kategorilerin yollarını da güncellemek (cascade) için kullanılır
    @Query(value = "SELECT * FROM categories WHERE path <@ CAST(:path AS ltree) AND id <> :excludeId", nativeQuery = true)
    List<Category> findDescendants(@Param("path") String path, @Param("excludeId") Long excludeId);

    @Query(value = "SELECT * FROM categories WHERE path = CAST(:path AS ltree) LIMIT 1", nativeQuery = true)
    java.util.Optional<Category> findByPath(@Param("path") String path);

    List<Category> findByAktifTrue();

    // Bir kategorinin (kendisi hariç) alt kategorisi var mı kontrol eder; silme öncesi kullanılır
    @Query(value = "SELECT EXISTS(SELECT 1 FROM categories WHERE path <@ CAST(:path AS ltree) AND path <> CAST(:path AS ltree))", nativeQuery = true)
    boolean hasChildren(@Param("path") String path);

    @Query(value = "SELECT EXISTS(SELECT 1 FROM categories WHERE path <@ CAST(:path AS ltree) AND path <> CAST(:path AS ltree) AND aktif = true)", nativeQuery = true)
    boolean hasActiveChildren(@Param("path") String path);
}