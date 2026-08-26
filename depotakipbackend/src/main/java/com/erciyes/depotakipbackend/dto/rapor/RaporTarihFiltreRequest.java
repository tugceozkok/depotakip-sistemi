package com.erciyes.depotakipbackend.dto.rapor;

import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

@Getter
@Setter
public class RaporTarihFiltreRequest {

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate baslangicTarihi;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate bitisTarihi;
}
