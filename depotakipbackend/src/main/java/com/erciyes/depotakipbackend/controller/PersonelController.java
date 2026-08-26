package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.PersonelRequest;
import com.erciyes.depotakipbackend.entity.Personel;
import com.erciyes.depotakipbackend.service.PersonelService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/personel")
@RequiredArgsConstructor
public class PersonelController {

    private final PersonelService personelService;

    @PostMapping("/ekle")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Personel> personelEkle(@RequestBody PersonelRequest request) {
        return ResponseEntity.ok(personelService.personelEkle(request));
    }

    @GetMapping("/liste")
    public ResponseEntity<List<Personel>> tumPersonelleriGetir(
            @RequestParam(name = "sadeceAktifler", required = false) Boolean sadeceAktifler
    ) {
        return ResponseEntity.ok(personelService.tumPersonelleriGetir(sadeceAktifler != null && sadeceAktifler));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Personel> personelGuncelle(@PathVariable Long id, @RequestBody PersonelRequest request) {
        return ResponseEntity.ok(personelService.personelGuncelle(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> personelSil(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean force) {
        personelService.personelSil(id, force);
        return ResponseEntity.noContent().build();
    }
}