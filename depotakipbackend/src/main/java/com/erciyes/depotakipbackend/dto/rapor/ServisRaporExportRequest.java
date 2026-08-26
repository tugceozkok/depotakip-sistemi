package com.erciyes.depotakipbackend.dto.rapor;

import com.erciyes.depotakipbackend.dto.HareketExportFormat;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ServisRaporExportRequest {

    private ServisRaporFiltreRequest filtre;

    private List<ServisRaporExportAlan> alanlar;

    @NotNull(message = "Dışa aktarma formatı (EXCEL/PDF) belirtilmelidir")
    private HareketExportFormat format;
}
