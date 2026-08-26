package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryRequest {
    private String name;
    private String path; // Hiyerarşi için (Örn: "elektronik.bilgisayar")
    private String description;
    private String tip; // KategoriTipi enum adı (Örn: "SARF_MALZEME"); boşsa İZLENEBİLİR_CİHAZ varsayılır
    private Boolean aktif;
}