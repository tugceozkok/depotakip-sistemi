package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LocationRequest {
    private String name;
    private String path; // Örn: "erciyes.muhendislik.bilgisayar.lab3"
    private String description;
    private Boolean aktif;
}