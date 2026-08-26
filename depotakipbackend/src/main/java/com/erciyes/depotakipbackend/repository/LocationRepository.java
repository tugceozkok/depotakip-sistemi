package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.Location;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LocationRepository extends JpaRepository<Location, Long> {

    boolean existsByName(String name);

    Optional<Location> findByName(String name);

    Optional<Location> findByDescription(String description);

    @Query(value = "SELECT EXISTS(SELECT 1 FROM locations WHERE path = CAST(:path AS ltree))", nativeQuery = true)
    boolean existsByPath(@Param("path") String path);

    @Query(value = "SELECT * FROM locations WHERE path <@ CAST(:path AS ltree) AND id <> :excludeId", nativeQuery = true)
    List<Location> findDescendants(@Param("path") String path, @Param("excludeId") Long excludeId);

    @Query(value = "SELECT * FROM locations WHERE path = CAST(:path AS ltree) LIMIT 1", nativeQuery = true)
    Optional<Location> findByPath(@Param("path") String path);

    List<Location> findByAktifTrue();

    @Query(value = "SELECT EXISTS(SELECT 1 FROM locations WHERE path <@ CAST(:path AS ltree) AND path <> CAST(:path AS ltree))", nativeQuery = true)
    boolean hasChildren(@Param("path") String path);

    @Query(value = "SELECT EXISTS(SELECT 1 FROM locations WHERE path <@ CAST(:path AS ltree) AND path <> CAST(:path AS ltree) AND aktif = true)", nativeQuery = true)
    boolean hasActiveChildren(@Param("path") String path);
}