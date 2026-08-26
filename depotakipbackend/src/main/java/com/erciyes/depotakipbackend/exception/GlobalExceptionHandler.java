package com.erciyes.depotakipbackend.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.util.HashMap;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@ControllerAdvice
public class GlobalExceptionHandler {

    // Kolon adı -> kullanıcıya gösterilecek Türkçe alan adı. Postgres'in "duplicate key ...
    // Detail: Key (kolon_adi)=(deger) already exists." mesajından kolon adını ayıklayıp
    // burada eşleştiriyoruz; ham SQL/Hibernate metni hiçbir zaman kullanıcıya sızmıyor.
    private static final Map<String, String> BENZERSIZLIK_ALAN_ETIKETLERI = Map.of(
            "barkod", "Barkod",
            "seri_no", "Seri Numarası",
            "tasinir_kayit_no", "Taşınır Kayıt No",
            "name", "İsim",
            "username", "Kullanıcı Adı",
            "sicil_no", "Sicil No",
            "liste_anahtari", "Liste değeri"
    );
    private static final Pattern KOLON_ADI_DESENI = Pattern.compile("Key \\(([a-z_]+)\\)=\\(([^)]*)\\)");

    // Veritabanı benzersizlik/bütünlük kısıtı ihlalleri (400 Bad Request) — ham SQL hatası yerine
    // anlaşılır Türkçe mesaj döner.
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrityViolation(DataIntegrityViolationException ex) {
        String kokNeden = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
        String mesaj = "Bu kayıt üzerinde işlem yapılamıyor. Veritabanı bütünlük kuralı ihlal edildi.";
        if (kokNeden != null) {
            String lower = kokNeden.toLowerCase();
            if (lower.contains("violates foreign key constraint") || lower.contains("is still referenced from table") || lower.contains("foreign key")) {
                mesaj = "Bu kayıt sistemdeki diğer veriler (hareket geçmişi, servis kayıtları, zimmet veya ürün modelleri) tarafından referans gösterildiği için silinemez.";
            } else if (lower.contains("duplicate key") || lower.contains("unique constraint") || lower.contains("already exists")) {
                Matcher m = KOLON_ADI_DESENI.matcher(kokNeden);
                if (m.find()) {
                    String kolonAdi = m.group(1);
                    String deger = m.group(2);
                    String alanEtiketi = BENZERSIZLIK_ALAN_ETIKETLERI.getOrDefault(kolonAdi, kolonAdi);
                    mesaj = deger.isBlank()
                            ? "\"" + alanEtiketi + "\" alanı boş bırakılamaz veya zaten aynı şekilde boş bırakılmış başka bir kayıt var."
                            : "\"" + alanEtiketi + "\" alanı için \"" + deger + "\" değeri zaten kullanımda. Lütfen farklı bir değer girin.";
                } else {
                    mesaj = "Bu kayıt başka bir kayıtla çakışıyor. Girdiğiniz bilgilerden biri (barkod, seri no, taşınır kayıt no vb.) zaten kullanımda olabilir.";
                }
            }
        }
        Map<String, String> error = new HashMap<>();
        error.put("hata", mesaj);
        return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
    }

    // Yetkisiz Erişim (403 Forbidden)
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleAccessDeniedException(AccessDeniedException ex) {
        Map<String, String> error = new HashMap<>();
        error.put("hata", "Bu işlem için yetkiniz yok.");
        return new ResponseEntity<>(error, HttpStatus.FORBIDDEN);
    }

    // Validasyon (@Valid) hataları (400 Bad Request)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach((error) -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });
        return new ResponseEntity<>(errors, HttpStatus.BAD_REQUEST);
    }

    // Bulunamadı hataları (404 Not Found)
    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> handleNotFoundException(NoSuchElementException ex) {
        Map<String, String> error = new HashMap<>();
        error.put("hata", ex.getMessage());
        return new ResponseEntity<>(error, HttpStatus.NOT_FOUND);
    }

    // İşlem mantığı hataları (400 Bad Request)
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> handleIllegalStateException(IllegalStateException ex) {
        Map<String, String> error = new HashMap<>();
        error.put("hata", ex.getMessage());
        return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
    }

    // Genel Runtime hataları (400 Bad Request)
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(RuntimeException ex) {
        Map<String, String> error = new HashMap<>();
        error.put("hata", ex.getMessage());
        return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
    }

    // Beklenmeyen sunucu hataları (500 Internal Server Error)
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleGenericException(Exception ex) {
        Map<String, String> error = new HashMap<>();
        error.put("hata", "Sunucu tarafında beklenmeyen bir hata oluştu.");
        return new ResponseEntity<>(error, HttpStatus.INTERNAL_SERVER_ERROR);
    }
}