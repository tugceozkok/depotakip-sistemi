package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.CategoryRequest;
import com.erciyes.depotakipbackend.entity.Category;
import com.erciyes.depotakipbackend.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/kategori")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @PostMapping("/ekle")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Category> kategoriEkle(@RequestBody CategoryRequest request) {
        Category kaydedilenKategori = categoryService.kategoriEkle(request);
        return ResponseEntity.ok(kaydedilenKategori);
    }

    @GetMapping("/liste")
    public ResponseEntity<List<Category>> tumKategorileriGetir(
            @RequestParam(name = "sadeceAktifler", required = false) Boolean sadeceAktifler
    ) {
        return ResponseEntity.ok(categoryService.tumKategorileriGetir(sadeceAktifler != null && sadeceAktifler));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Category> kategoriGuncelle(@PathVariable Long id, @RequestBody CategoryRequest request) {
        Category guncellenenKategori = categoryService.kategoriGuncelle(id, request);
        return ResponseEntity.ok(guncellenenKategori);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> kategoriSil(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean force) {
        categoryService.kategoriSil(id, force);
        return ResponseEntity.noContent().build();
    }
}