package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SarfMalzemeGonderRequest {

    @NotNull(message = "Ürün seçilmelidir")
    private Long urunKatalogId;

    @NotNull(message = "Hedef lokasyon seçilmelidir")
    private Long hedefLokasyonId;

    @NotNull(message = "Adet girilmelidir")
    @Min(value = 1, message = "Adet en az 1 olmalıdır")
    private Integer adet;

    private String aciklama;
}
