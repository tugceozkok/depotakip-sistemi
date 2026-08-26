package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniGuncelleRequest;
import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniRequest;
import com.erciyes.depotakipbackend.dto.TeknikOzellikAlaniResponse;
import com.erciyes.depotakipbackend.service.TeknikOzellikAlaniService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/teknik-ozellik-alanlari")
@RequiredArgsConstructor
public class TeknikOzellikAlaniController {

    private final TeknikOzellikAlaniService teknikOzellikAlaniService;

    @GetMapping
    public ResponseEntity<List<TeknikOzellikAlaniResponse>> alanlariGetir(
            @RequestParam("kategoriId") Long kategoriId,
            @RequestParam(name = "sadeceAktifler", defaultValue = "true") boolean sadeceAktifler
    ) {
        List<TeknikOzellikAlaniResponse> yanit = teknikOzellikAlaniService.alanlariGetir(kategoriId, sadeceAktifler).stream()
                .map(TeknikOzellikAlaniResponse::new)
                .toList();
        return ResponseEntity.ok(yanit);
    }

    @PostMapping("/ekle")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<TeknikOzellikAlaniResponse> alanEkle(@RequestBody @Valid TeknikOzellikAlaniRequest request) {
        TeknikOzellikAlaniResponse yanit = new TeknikOzellikAlaniResponse(teknikOzellikAlaniService.alanEkle(request));
        return ResponseEntity.ok(yanit);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<TeknikOzellikAlaniResponse> alanGuncelle(
            @PathVariable("id") Long id,
            @RequestBody @Valid TeknikOzellikAlaniGuncelleRequest request
    ) {
        TeknikOzellikAlaniResponse yanit = new TeknikOzellikAlaniResponse(teknikOzellikAlaniService.alanGuncelle(id, request));
        return ResponseEntity.ok(yanit);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> alanSil(@PathVariable("id") Long id) {
        teknikOzellikAlaniService.alanSil(id);
        return ResponseEntity.noContent().build();
    }
}

