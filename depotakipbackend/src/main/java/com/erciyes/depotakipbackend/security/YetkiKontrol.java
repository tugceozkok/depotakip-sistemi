package com.erciyes.depotakipbackend.security;

import org.springframework.security.core.context.SecurityContextHolder;

// force=true parametreli silme uçlarında admin kontrolü için — @PreAuthorize'daki
// parametre adı bağlama (#force) yerine burada elle kontrol ediliyor, çünkü derleyicinin
// -parameters bayrağıyla derlendiği garanti değil (bkz. proje notları).
public final class YetkiKontrol {

    private YetkiKontrol() {}

    public static boolean adminMi() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ADMIN"));
    }
}
