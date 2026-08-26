package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.rapor.*;
import com.erciyes.depotakipbackend.entity.ServisKaydi;
import com.erciyes.depotakipbackend.repository.ServisKaydiRepository;
import com.erciyes.depotakipbackend.service.RaporService;
import com.erciyes.depotakipbackend.service.ServisRaporExportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/rapor")
@RequiredArgsConstructor
public class RaporController {

    private final RaporService raporService;
    private final ServisKaydiRepository servisKaydiRepository;
    private final ServisRaporExportService servisRaporExportService;

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardOzetResponse> getDashboardOzet() {
        return ResponseEntity.ok(raporService.getDashboardOzet());
    }

    @GetMapping("/servis-istatistikleri")
    public ResponseEntity<ServisIstatistikResponse> getServisIstatistikleri(RaporTarihFiltreRequest filtre) {
        return ResponseEntity.ok(raporService.getServisIstatistikleri(filtre));
    }

    @GetMapping("/fakulte-dagilimi")
    public ResponseEntity<List<FakulteServisDagilimResponse>> getFakulteServisDagilimi(RaporTarihFiltreRequest filtre) {
        return ResponseEntity.ok(raporService.getFakulteServisDagilimi(filtre));
    }

    @GetMapping("/kategori-dagilimi")
    public ResponseEntity<List<KategoriServisDagilimResponse>> getKategoriServisDagilimi(RaporTarihFiltreRequest filtre) {
        return ResponseEntity.ok(raporService.getKategoriServisDagilimi(filtre));
    }

    @GetMapping("/servis-gecmisi/{barkod}")
    public ResponseEntity<List<ServisKaydi>> getCihazServisGecmisi(@PathVariable String barkod) {
        return ResponseEntity.ok(servisKaydiRepository.findByEnvanterKalemiBarkodOrderByIslemTarihiDesc(barkod));
    }

    // --- YENİ DİNAMİK SERVİS RAPORLAMA VE EXPORT ENDPOINTLERİ ---

    @GetMapping("/servis-detay")
    public ResponseEntity<ServisDetayRaporPageResponse> getServisDetayRaporu(
            ServisRaporFiltreRequest filtre,
            @PageableDefault(size = 20, sort = "islemTarihi", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(raporService.getServisDetayRaporu(filtre, pageable));
    }

    @PostMapping("/servis-export")
    public ResponseEntity<byte[]> servisRaporuDisaAktar(@RequestBody @Valid ServisRaporExportRequest request) {
        List<ServisDetayRaporItemResponse> tumVeriler = raporService.getTumFiltreliServisDetayRaporu(request.getFiltre());
        byte[] dosyaBytes = servisRaporExportService.disaAktar(request, tumVeriler);

        String dosyaAdi = "servis_raporu_" + LocalDate.now();
        MediaType mediaType;
        if (request.getFormat() == com.erciyes.depotakipbackend.dto.HareketExportFormat.EXCEL) {
            dosyaAdi += ".xlsx";
            mediaType = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        } else {
            dosyaAdi += ".pdf";
            mediaType = MediaType.APPLICATION_PDF;
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + dosyaAdi + "\"")
                .contentType(mediaType)
                .body(dosyaBytes);
    }

    @GetMapping("/sik-arizalanan-cihazlar")
    public ResponseEntity<List<SikArizalananCihazItem>> getSikArizalananCihazlar(
            @RequestParam(name = "esik", defaultValue = "3") long esik
    ) {
        return ResponseEntity.ok(raporService.getSikArizalananCihazlar(esik));
    }
}
