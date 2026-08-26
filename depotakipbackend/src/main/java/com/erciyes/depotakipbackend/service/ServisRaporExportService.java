package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.rapor.ServisDetayRaporItemResponse;
import com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportRequest;

import java.util.List;

public interface ServisRaporExportService {

    byte[] disaAktar(ServisRaporExportRequest request, List<ServisDetayRaporItemResponse> veriler);
}
