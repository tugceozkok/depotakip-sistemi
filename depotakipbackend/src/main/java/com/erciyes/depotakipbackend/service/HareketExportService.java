package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.HareketExportRequest;

public interface HareketExportService {

    // Filtreye uyan hareketleri, istenen sütunlarla (alanlar) istenen formatta (Excel/PDF)
    // dosya baytlarına dönüştürür.
    byte[] disaAktar(HareketExportRequest request);
}
