package com.erciyes.depotakipbackend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AuthMeResponse {
    private Long id;
    private String username;
    private String role;
    private boolean aktif;
}
