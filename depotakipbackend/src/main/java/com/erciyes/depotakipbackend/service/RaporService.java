package com.erciyes.depotakipbackend.service;

import com.erciyes.depotakipbackend.dto.rapor.*;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface RaporService {

    DashboardOzetResponse getDashboardOzet();

    ServisIstatistikResponse getServisIstatistikleri(RaporTarihFiltreRequest filtre);

    List<FakulteServisDagilimResponse> getFakulteServisDagilimi(RaporTarihFiltreRequest filtre);

    List<KategoriServisDagilimResponse> getKategoriServisDagilimi(RaporTarihFiltreRequest filtre);

    ServisDetayRaporPageResponse getServisDetayRaporu(ServisRaporFiltreRequest filtre, Pageable pageable);

    List<ServisDetayRaporItemResponse> getTumFiltreliServisDetayRaporu(ServisRaporFiltreRequest filtre);

    List<SikArizalananCihazItem> getSikArizalananCihazlar(long esik);
}
