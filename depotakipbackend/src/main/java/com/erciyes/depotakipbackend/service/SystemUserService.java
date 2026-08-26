package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.SystemUserGuncelleRequest;
import com.erciyes.depotakipbackend.dto.SystemUserRequest;
import com.erciyes.depotakipbackend.entity.SystemUser;
import java.util.List;

public interface SystemUserService {
    SystemUser kullaniciOlustur(SystemUserRequest request);

    List<SystemUser> tumKullanicilariGetir();

    SystemUser kullaniciGuncelle(Long id, SystemUserGuncelleRequest request);

    void kullaniciSil(Long id);
}