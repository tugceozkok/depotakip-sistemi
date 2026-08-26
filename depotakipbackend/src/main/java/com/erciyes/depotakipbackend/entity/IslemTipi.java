package com.erciyes.depotakipbackend.entity;

public enum IslemTipi {
    ZIMMETLEME,      // Cihazın bir personele verilmesi
    IADE,            // Personelden depoya geri alınması
    YER_DEGISIMI,    // Cihazın bir labdan/odadan diğerine aktarılması
    TAMIRE_GONDERME, // Arızalanan cihazın servise yollanması
    HURDAYA_AYIRMA,  // Cihazın kullanım dışı bırakılması
    HURDADAN_GERI_ALMA, // Yanlışlıkla hurdaya ayrılan bir cihazın depoya geri alınması
    SARF_MALZEME_GONDERIMI, // Sarf malzeme stoğundan bir lokasyona gönderim
    STOK_GIRISI, // Sarf malzeme stoğuna giriş (SARF_MALZEME_GONDERIMI'nin tersi yönü)
    SARF_MALZEME_KULLANIMI, // Sarf malzeme doğrudan tüketildi/kullanıldı (hedef lokasyon yok, sadece stok düşer)
    BILGI_GUNCELLEME, // Cihazın kimlik/model bilgilerinin düzenlenmesi (durum/lokasyon/zimmet değişmez)
    KAYIT_OLUSTURULDU, // Sisteme yeni bir cihaz ya da sarf malzeme ürünü ilk kez eklendi
    // Servis Kaydı formunda kullanıcı "işlem türü" seçmez — kaydedince sistem hangi
    // alanın (Mevcut Durum/Zimmet Sahibi/Birim-Altbirim/Geldiği Yer) değiştiğini kendisi
    // tespit edip her biri için ayrı bir ALAN_DEGISTI satırı üretir (bkz. alanAdi/eskiDegerMetin/
    // yeniDegerMetin alanları, EnvanterHareketi.java). Yukarıdaki ZIMMETLEME/IADE/YER_DEGISIMI/
    // TAMIRE_GONDERME/HURDAYA_AYIRMA/HURDADAN_GERI_ALMA/BILGI_GUNCELLEME değerleri artık yeni
    // kayıt üretmez, sadece geçmiş (tarihsel) kayıtlarda görünmeye devam eder.
    ALAN_DEGISTI
}