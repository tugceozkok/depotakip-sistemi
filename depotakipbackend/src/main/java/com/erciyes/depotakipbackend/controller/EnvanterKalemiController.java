package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.CihazGuncelleRequest;
import com.erciyes.depotakipbackend.dto.YeniCihazRequest;
import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import com.erciyes.depotakipbackend.security.YetkiKontrol;
import com.erciyes.depotakipbackend.service.EnvanterKalemiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/envanter")
@RequiredArgsConstructor
public class EnvanterKalemiController {

    private final EnvanterKalemiService envanterKalemiService;

    @PostMapping("/ekle")
    public ResponseEntity<EnvanterKalemi> cihazEkle(@RequestBody @Valid YeniCihazRequest request) {
        EnvanterKalemi yeniCihaz = envanterKalemiService.cihazEkle(request);
        return ResponseEntity.ok(yeniCihaz);
    }

    // Arayüzde cihaz detaylarını getirecek uç nokta
    @GetMapping("/detay/{barkod}")
    public ResponseEntity<EnvanterKalemi> cihaziGetir(@PathVariable String barkod) {
        return ResponseEntity.ok(envanterKalemiService.barkodaGoreGetir(barkod));
    }

    // Envanter Listesi ekranı için tüm cihazları getirecek uç nokta
    @GetMapping("/liste")
    public ResponseEntity<List<EnvanterKalemi>> tumCihazlariGetir() {
        return ResponseEntity.ok(envanterKalemiService.tumCihazlariGetir());
    }

    // Cihazın kendi kimlik bilgilerini günceller (durum/lokasyon/personel hariç)
    @PutMapping("/{id}")
    public ResponseEntity<EnvanterKalemi> cihazGuncelle(@PathVariable Long id, @RequestBody @Valid CihazGuncelleRequest request) {
        return ResponseEntity.ok(envanterKalemiService.cihazGuncelle(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cihazSil(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean force) {
        if (force && !YetkiKontrol.adminMi()) {
            throw new AccessDeniedException("Bu işlemi sadece Admin rolündeki kullanıcılar yapabilir.");
        }
        envanterKalemiService.cihazSil(id, force);
        return ResponseEntity.noContent().build();
    }

    // Bir cihaza (kasaya) şu an takılı olan barkodlu/seri nolu bileşenleri (RAM, SSD vb.) getirir
    @GetMapping("/bilesenler/{barkod}")
    public ResponseEntity<List<EnvanterKalemi>> bilesenleriGetir(@PathVariable String barkod) {
        return ResponseEntity.ok(envanterKalemiService.bilesenleriGetir(barkod));
    }

    // Bir bileşeni (RAM, SSD vb.) kendi detay sayfasından tek tıkla ana cihazından çıkarır
    @PostMapping("/{id}/bilesen-cikar")
    public ResponseEntity<EnvanterKalemi> bilesenCikar(@PathVariable Long id) {
        return ResponseEntity.ok(envanterKalemiService.bilesenCikar(id));
    }
}