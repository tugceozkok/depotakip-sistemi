package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.HareketFiltreRequest;
import com.erciyes.depotakipbackend.dto.SarfMalzemeGonderRequest;
import com.erciyes.depotakipbackend.dto.SarfMalzemeKullanRequest;
import com.erciyes.depotakipbackend.dto.ServisKaydiRequest;
import com.erciyes.depotakipbackend.dto.StokGirisiRequest;
import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import java.util.List;

public interface EnvanterHareketiService {
    EnvanterHareketi servisKaydiOlustur(ServisKaydiRequest request);

    // Yeni eklenen metod
    List<EnvanterHareketi> hareketGecmisiniGetir(String barkod);

    List<EnvanterHareketi> tumHareketleriGetir();

    // Hareket Geçmişi (Loglar) ekranı için tarih aralığı/lokasyon/personel/kategori/yapılan
    // işlem türüne göre filtrelenmiş liste — export akışı da aynı metodu kullanır.
    List<EnvanterHareketi> hareketleriFiltrele(HareketFiltreRequest filtre);

    EnvanterHareketi sarfMalzemeGonder(SarfMalzemeGonderRequest request);

    EnvanterHareketi stokGirisiYap(StokGirisiRequest request);

    EnvanterHareketi sarfMalzemeKullan(SarfMalzemeKullanRequest request);
}