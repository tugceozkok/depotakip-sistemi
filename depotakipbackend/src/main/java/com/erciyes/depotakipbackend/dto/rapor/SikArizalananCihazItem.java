package com.erciyes.depotakipbackend.dto.rapor;

import com.erciyes.depotakipbackend.entity.CihazDurumu;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SikArizalananCihazItem {

    private Long cihazId;
    private String barkod;
    private String urunAdi;
    private CihazDurumu durum;
    private LocalDateTime sonServisTarihi;
    private Long servisSayisi;
}
