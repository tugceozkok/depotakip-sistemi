package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.UrunKatalogRequest;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import com.erciyes.depotakipbackend.service.UrunKatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/katalog")
@RequiredArgsConstructor
public class UrunKatalogController {

    private final UrunKatalogService urunKatalogService;

    @PostMapping("/ekle")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<UrunKatalog> katalogEkle(@RequestBody UrunKatalogRequest request) {
        UrunKatalog kaydedilenKatalog = urunKatalogService.katalogEkle(request);
        return ResponseEntity.ok(kaydedilenKatalog);
    }

    @GetMapping("/liste")
    public ResponseEntity<List<UrunKatalog>> tumKataloglariGetir() {
        return ResponseEntity.ok(urunKatalogService.tumKataloglariGetir());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<UrunKatalog> katalogGuncelle(@PathVariable Long id, @RequestBody UrunKatalogRequest request) {
        return ResponseEntity.ok(urunKatalogService.katalogGuncelle(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> katalogSil(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean force) {
        urunKatalogService.katalogSil(id, force);
        return ResponseEntity.noContent().build();
    }
}