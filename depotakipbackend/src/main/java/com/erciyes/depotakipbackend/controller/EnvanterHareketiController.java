package com.erciyes.depotakipbackend.controller;

import com.erciyes.depotakipbackend.dto.HareketExportFormat;
import com.erciyes.depotakipbackend.dto.HareketExportRequest;
import com.erciyes.depotakipbackend.dto.HareketFiltreRequest;
import com.erciyes.depotakipbackend.dto.SarfMalzemeGonderRequest;
import com.erciyes.depotakipbackend.dto.SarfMalzemeKullanRequest;
import com.erciyes.depotakipbackend.dto.ServisKaydiRequest;
import com.erciyes.depotakipbackend.dto.StokGirisiRequest;
import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.service.EnvanterHareketiService;
import com.erciyes.depotakipbackend.service.HareketExportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequestMapping("/api/v1/hareket")
@RequiredArgsConstructor
public class EnvanterHareketiController {

    private final EnvanterHareketiService envanterHareketiService;
    private final HareketExportService hareketExportService;

    @PostMapping("/servis-kaydi")
    public ResponseEntity<EnvanterHareketi> servisKaydiOlustur(@RequestBody @Valid ServisKaydiRequest request) {
        return ResponseEntity.ok(envanterHareketiService.servisKaydiOlustur(request));
    }

    @PostMapping("/sarf-malzeme-gonder")
    public ResponseEntity<EnvanterHareketi> sarfMalzemeGonder(@RequestBody @Valid SarfMalzemeGonderRequest request) {
        return ResponseEntity.ok(envanterHareketiService.sarfMalzemeGonder(request));
    }

    @PostMapping("/stok-girisi")
    public ResponseEntity<EnvanterHareketi> stokGirisiYap(@RequestBody @Valid StokGirisiRequest request) {
        return ResponseEntity.ok(envanterHareketiService.stokGirisiYap(request));
    }

    @PostMapping("/sarf-malzeme-kullan")
    public ResponseEntity<EnvanterHareketi> sarfMalzemeKullan(@RequestBody @Valid SarfMalzemeKullanRequest request) {
        return ResponseEntity.ok(envanterHareketiService.sarfMalzemeKullan(request));
    }

    // Arayüzde geçmiş hareketleri getirecek uç nokta
    @GetMapping("/gecmis/{barkod}")
    public ResponseEntity<List<EnvanterHareketi>> cihazGecmisiniGetir(@PathVariable String barkod) {
        return ResponseEntity.ok(envanterHareketiService.hareketGecmisiniGetir(barkod));
    }

    // Hareket Geçmişi (Loglar) ekranı için hareketleri getirecek uç nokta. Filtre alanlarının
    // hepsi opsiyoneldir; hiçbiri gönderilmezse tüm hareketler döner (eski davranışla aynı).
    @GetMapping("/liste")
    public ResponseEntity<List<EnvanterHareketi>> tumHareketleriGetir(HareketFiltreRequest filtre) {
        return ResponseEntity.ok(envanterHareketiService.hareketleriFiltrele(filtre));
    }

    // Hareket Geçmişi ekranındaki "Dışa Aktar" butonu için: filtreye uyan kayıtları, seçilen
    // sütunlarla (alanlar) Excel ya da PDF olarak indirilebilir dosya haline getirir.
    @PostMapping("/disa-aktar")
    public ResponseEntity<byte[]> disaAktar(@RequestBody HareketExportRequest request) {
        byte[] dosya = hareketExportService.disaAktar(request);

        String tarihDamgasi = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        boolean pdf = request.getFormat() == HareketExportFormat.PDF;
        String dosyaAdi = "hareket-gecmisi-" + tarihDamgasi + (pdf ? ".pdf" : ".xlsx");
        MediaType mediaType = pdf
                ? MediaType.APPLICATION_PDF
                : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(dosyaAdi).build().toString())
                .body(dosya);
    }
}