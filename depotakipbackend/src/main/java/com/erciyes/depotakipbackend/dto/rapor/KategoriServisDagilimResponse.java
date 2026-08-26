package com.erciyes.depotakipbackend.dto.rapor;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class KategoriServisDagilimResponse {
    private Long kategoriId;
    private String kategoriAdi;
    private long servisSayisi;
}
