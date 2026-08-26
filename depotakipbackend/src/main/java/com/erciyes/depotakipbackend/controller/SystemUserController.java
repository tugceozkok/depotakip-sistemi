package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.SystemUserGuncelleRequest;
import com.erciyes.depotakipbackend.dto.SystemUserRequest;
import com.erciyes.depotakipbackend.entity.SystemUser;
import com.erciyes.depotakipbackend.service.SystemUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/kullanici")
@RequiredArgsConstructor
public class SystemUserController {

    private final SystemUserService systemUserService;

    // Sadece rolü ADMIN olan yetkililer sisteme yeni kullanıcı ekleyebilir
    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/ekle")
    public ResponseEntity<SystemUser> kullaniciEkle(@RequestBody @Valid SystemUserRequest request) {
        // Servisteki doğru metod adı olan 'kullaniciOlustur' kullanıldı
        return ResponseEntity.ok(systemUserService.kullaniciOlustur(request));
    }

    // Kullanıcı Yönetimi ekranı için mevcut kullanıcıları listeler (şifreler @JsonIgnore ile hiç dönmez)
    @PreAuthorize("hasAuthority('ADMIN')")
    @GetMapping("/liste")
    public ResponseEntity<List<SystemUser>> kullanicilariGetir() {
        return ResponseEntity.ok(systemUserService.tumKullanicilariGetir());
    }

    // Kullanıcı Yönetimi ekranından rol değiştirme ve/veya şifre sıfırlama — sadece Admin
    @PreAuthorize("hasAuthority('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<SystemUser> kullaniciGuncelle(@PathVariable Long id, @RequestBody @Valid SystemUserGuncelleRequest request) {
        return ResponseEntity.ok(systemUserService.kullaniciGuncelle(id, request));
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> kullaniciSil(@PathVariable Long id) {
        systemUserService.kullaniciSil(id);
        return ResponseEntity.noContent().build();
    }
}