package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.AuthMeResponse;
import com.erciyes.depotakipbackend.entity.SystemUser;
import com.erciyes.depotakipbackend.repository.SystemUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final SystemUserRepository systemUserRepository;

    @GetMapping("/me")
    public ResponseEntity<AuthMeResponse> me() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null) {
            return ResponseEntity.status(401).build();
        }

        SystemUser user = systemUserRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new NoSuchElementException("Kullanıcı bulunamadı: " + auth.getName()));

        return ResponseEntity.ok(new AuthMeResponse(
                user.getId(),
                user.getUsername(),
                user.getRole(),
                user.isAktif()
        ));
    }
}
