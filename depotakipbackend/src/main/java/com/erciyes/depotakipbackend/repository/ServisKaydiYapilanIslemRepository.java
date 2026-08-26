package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.ServisKaydiYapilanIslem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServisKaydiYapilanIslemRepository extends JpaRepository<ServisKaydiYapilanIslem, Long> {
    boolean existsByListeDegeriId(Long listeDegeriId);
}
