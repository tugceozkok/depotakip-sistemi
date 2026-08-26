package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.SystemUserGuncelleRequest;
import com.erciyes.depotakipbackend.dto.SystemUserRequest;
import com.erciyes.depotakipbackend.entity.SystemUser;
import com.erciyes.depotakipbackend.repository.EnvanterHareketiRepository;
import com.erciyes.depotakipbackend.repository.ServisKaydiRepository;
import com.erciyes.depotakipbackend.repository.SystemUserRepository;
import com.erciyes.depotakipbackend.service.SystemUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SystemUserServiceImpl implements SystemUserService {

    private final SystemUserRepository systemUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final ServisKaydiRepository servisKaydiRepository;

    private void rolGecerliMi(String role) {
        if (role == null || (!role.equals("ADMIN") && !role.equals("DEPO"))) {
            throw new IllegalArgumentException("Hata: Geçersiz rol! Rol yalnızca 'ADMIN' veya 'DEPO' olabilir.");
        }
    }

    @Override
    @Transactional
    public SystemUser kullaniciOlustur(SystemUserRequest request) {
        rolGecerliMi(request.getRole());

        if (systemUserRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Hata: Bu kullanıcı adı (" + request.getUsername() + ") zaten kullanılıyor!");
        }

        SystemUser newUser = new SystemUser();
        newUser.setUsername(request.getUsername());
        newUser.setPassword(passwordEncoder.encode(request.getPassword()));
        newUser.setRole(request.getRole());
        newUser.setAktif(true);

        return systemUserRepository.save(newUser);
    }

    @Override
    public List<SystemUser> tumKullanicilariGetir() {
        return systemUserRepository.findAll();
    }

    @Override
    @Transactional
    public SystemUser kullaniciGuncelle(Long id, SystemUserGuncelleRequest request) {
        SystemUser kullanici = systemUserRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li kullanıcı bulunamadı!"));

        if (request.getRole() != null && !request.getRole().isBlank()) {
            rolGecerliMi(request.getRole());
        }

        String aktifKullaniciAdi = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getName()
                : null;

        boolean rolDegisiyor = request.getRole() != null && !request.getRole().isBlank()
                && !request.getRole().equals(kullanici.getRole());

        if (rolDegisiyor) {
            if (kullanici.getUsername().equals(aktifKullaniciAdi)) {
                throw new IllegalStateException("Hata: Kendi rolünüzü değiştiremezsiniz — sistem dışında kalmanızı önlemek için bu işlem engellenir.");
            }
            kullanici.setRole(request.getRole());
        }

        if (request.getAktif() != null) {
            if (!request.getAktif() && kullanici.getUsername().equals(aktifKullaniciAdi)) {
                throw new IllegalStateException("Hata: Kendi hesabınızı pasife alamazsınız.");
            }
            kullanici.setAktif(request.getAktif());
        }

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            kullanici.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        return systemUserRepository.save(kullanici);
    }

    @Override
    @Transactional
    public void kullaniciSil(Long id) {
        SystemUser kullanici = systemUserRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li kullanıcı bulunamadı!"));

        String aktifKullaniciAdi = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getName()
                : null;

        if (kullanici.getUsername().equals(aktifKullaniciAdi)) {
            throw new IllegalStateException("Hata: Kendi hesabınızı silemezsiniz.");
        }

        boolean hasMovement = envanterHareketiRepository.existsByIslemYapanId(id);
        boolean hasService = servisKaydiRepository.existsByIslemYapanId(id);

        if (hasMovement || hasService) {
            // İşlem geçmişi olan kullanıcı fiziksel silinmez, audit korunur
            kullanici.setAktif(false);
            systemUserRepository.save(kullanici);
        } else {
            systemUserRepository.delete(kullanici);
        }
    }
}