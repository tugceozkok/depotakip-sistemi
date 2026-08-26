package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.ListeDegeriGuncelleRequest;
import com.erciyes.depotakipbackend.dto.ListeDegeriRequest;
import com.erciyes.depotakipbackend.entity.ListeDegeri;
import com.erciyes.depotakipbackend.service.ListeDegeriService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/liste-degerleri")
@RequiredArgsConstructor
public class ListeDegeriController {

    private final ListeDegeriService listeDegeriService;

    @GetMapping
    public ResponseEntity<List<ListeDegeri>> listeGetir(
            @RequestParam("anahtar") String anahtar,
            @RequestParam(name = "sadeceAktifler", defaultValue = "true") boolean sadeceAktifler
    ) {
        return ResponseEntity.ok(listeDegeriService.listeGetir(anahtar, sadeceAktifler));
    }

    @PostMapping("/ekle")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<ListeDegeri> degerEkle(@RequestBody @Valid ListeDegeriRequest request) {
        ListeDegeri yeniDeger = listeDegeriService.degerEkle(request.getListeAnahtari(), request.getDeger());
        return ResponseEntity.ok(yeniDeger);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<ListeDegeri> degerGuncelle(
            @PathVariable("id") Long id,
            @RequestBody @Valid ListeDegeriGuncelleRequest request
    ) {
        return ResponseEntity.ok(listeDegeriService.degerGuncelle(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> degerSil(@PathVariable("id") Long id) {
        listeDegeriService.degerSil(id);
        return ResponseEntity.noContent().build();
    }
}

