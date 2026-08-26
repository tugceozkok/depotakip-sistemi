package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SystemUserRequest {

    @NotBlank(message = "Kullanıcı adı boş bırakılamaz")
    private String username;

    @NotBlank(message = "Şifre boş bırakılamaz")
    @Size(min = 6, message = "Şifre en az 6 karakter olmalıdır")
    private String password;

    // NOT: Spring Security'de hasAuthority kullandığımız için başına "ROLE_" EKLEMEDEN doğrudan "ADMIN" veya "DEPO" gönderilmelidir.
    @NotBlank(message = "Rol boş bırakılamaz")
    @jakarta.validation.constraints.Pattern(regexp = "^(ADMIN|DEPO)$", message = "Rol yalnızca 'ADMIN' veya 'DEPO' olabilir")
    private String role;
}