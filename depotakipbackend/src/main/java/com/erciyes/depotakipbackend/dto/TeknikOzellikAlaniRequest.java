package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class TeknikOzellikAlaniRequest {
    private Long kategoriId;
    private String alanEtiketi;
    private List<String> secenekler;
}
