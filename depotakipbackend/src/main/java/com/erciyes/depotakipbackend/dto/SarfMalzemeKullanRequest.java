package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

// SARF_MALZEME_GONDERIMI'nden farkı: hedef lokasyon yok — doğrudan tüketim/kullanım.
@Getter
@Setter
public class SarfMalzemeKullanRequest {

    @NotNull(message = "Ürün seçilmelidir")
    private Long urunKatalogId;

    @NotNull(message = "Adet girilmelidir")
    @Min(value = 1, message = "Adet en az 1 olmalıdır")
    private Integer adet;

    private String aciklama;
}
