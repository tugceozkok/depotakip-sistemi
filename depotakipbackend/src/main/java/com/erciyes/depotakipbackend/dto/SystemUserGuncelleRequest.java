package com.erciyes.depotakipbackend.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

// Kullanıcı Yönetimi düzenleme formu: rol ve/veya şifre ayrı ayrı güncellenebilir,
// bu yüzden SystemUserRequest'in aksine ikisi de opsiyonel (boş bırakılan alan değişmez).
@Getter
@Setter
public class SystemUserGuncelleRequest {

    // NOT: Spring Security'de hasAuthority kullandığımız için başına "ROLE_" EKLEMEDEN doğrudan "ADMIN"/"DEPO" gönderilmelidir.
    @jakarta.validation.constraints.Pattern(regexp = "^(ADMIN|DEPO)$", message = "Rol yalnızca 'ADMIN' veya 'DEPO' olabilir")
    private String role;

    @Size(min = 6, message = "Şifre en az 6 karakter olmalıdır")
    private String password;

    private Boolean aktif;
}
