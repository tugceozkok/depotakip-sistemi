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
public class TeknikOzellikAlaniGuncelleRequest {

    @NotBlank(message = "Özellik başlığı boş olamaz")
    private String alanEtiketi;

    private Boolean aktif;
}
