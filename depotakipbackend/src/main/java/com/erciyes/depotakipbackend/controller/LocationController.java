package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.LocationRequest;
import com.erciyes.depotakipbackend.entity.Location;
import com.erciyes.depotakipbackend.security.YetkiKontrol;
import com.erciyes.depotakipbackend.service.LocationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/lokasyon")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    @PostMapping("/ekle")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Location> lokasyonEkle(@RequestBody LocationRequest request) {
        return ResponseEntity.ok(locationService.lokasyonEkle(request));
    }

    @GetMapping("/liste")
    public ResponseEntity<List<Location>> tumLokasyonlariGetir(
            @RequestParam(name = "sadeceAktifler", required = false) Boolean sadeceAktifler
    ) {
        return ResponseEntity.ok(locationService.tumLokasyonlariGetir(sadeceAktifler != null && sadeceAktifler));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Location> lokasyonGuncelle(@PathVariable Long id, @RequestBody LocationRequest request) {
        Location guncellenenLokasyon = locationService.lokasyonGuncelle(id, request);
        return ResponseEntity.ok(guncellenenLokasyon);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> lokasyonSil(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean force) {
        locationService.lokasyonSil(id, force);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/import")
    public ResponseEntity<String> exceldenAktar(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body("Lütfen geçerli bir Excel dosyası yükleyin.");
        }

        locationService.importLocationsFromExcel(file);
        return ResponseEntity.ok("Bölümler ve lokasyonlar Excel'den başarıyla sisteme aktarıldı.");
    }
}