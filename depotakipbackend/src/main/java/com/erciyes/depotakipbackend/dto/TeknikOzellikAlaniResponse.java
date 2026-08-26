package com.erciyes.depotakipbackend.dto;

import com.erciyes.depotakipbackend.entity.TeknikOzellikAlani;
import lombok.Getter;

// TeknikOzellikAlani entity'sini çıplak dönmemek için — kategori LAZY ilişkisinin
// serileştirmede tetiklenmesini önler, sadece frontend'in ihtiyaç duyduğu alanları taşır.
@Getter
public class TeknikOzellikAlaniResponse {
    private final Long id;
    private final Long kategoriId;
    private final String alanAnahtari;
    private final String alanEtiketi;
    private final Integer siraNo;
    private final boolean aktif;

    public TeknikOzellikAlaniResponse(TeknikOzellikAlani alan) {
        this.id = alan.getId();
        this.kategoriId = alan.getKategori().getId();
        this.alanAnahtari = alan.getAlanAnahtari();
        this.alanEtiketi = alan.getAlanEtiketi();
        this.siraNo = alan.getSiraNo();
        this.aktif = alan.isAktif();
    }
}
