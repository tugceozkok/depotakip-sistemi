package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ListeDegeriGuncelleRequest {

    @NotBlank(message = "Değer boş olamaz")
    private String deger;

    private Boolean aktif;
}
