package com.erciyes.depotakipbackend.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

// Hareket Geçmişi ekranındaki "Dışa Aktar" isteği: filtre alanları (HareketFiltreRequest'ten
// miras) + hangi formatta (Excel/PDF) ve hangi sütunlarla dışa aktarılacağı.
@Getter
@Setter
public class HareketExportRequest extends HareketFiltreRequest {

    private HareketExportFormat format = HareketExportFormat.EXCEL;

    // Boş/null bırakılırsa HareketExportAlan.VARSAYILAN kullanılır
    private List<HareketExportAlan> alanlar;
}
