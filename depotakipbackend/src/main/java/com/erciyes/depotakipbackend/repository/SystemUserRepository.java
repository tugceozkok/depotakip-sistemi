package com.erciyes.depotakipbackend.repository;

import com.erciyes.depotakipbackend.entity.SystemUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SystemUserRepository extends JpaRepository<SystemUser, Long> {

    // Kullanıcı giriş (Login) yaparken Spring Security'nin kullanacağı metod
    Optional<SystemUser> findByUsername(String username);

    // Yeni hesap açılırken aynı kullanıcı adından var mı diye kontrol etmek için
    boolean existsByUsername(String username);
}